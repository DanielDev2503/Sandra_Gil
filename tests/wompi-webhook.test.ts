import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  processWompiWebhook,
  type WebhookOrderRecord,
  type WebhookTransactionClient,
  type WompiWebhookDependencies,
} from '../lib/wompi-webhook';

const WEBHOOK_SECRET = 'test_events_secret_12345';
const ORDER_ID = '44444444-4444-4444-8444-444444444444';
const PRODUCT_ID = '11111111-1111-4111-8111-111111111111';

function getNested(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && Object.prototype.hasOwnProperty.call(acc, part)) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj);
}

function signPayload(
  payload: Record<string, unknown>,
  properties: string[],
  secret = WEBHOOK_SECRET,
  uppercase = false
): Record<string, unknown> {
  const concatenatedValues = properties
    .map((prop) => {
      const resolved = prop.startsWith('transaction.') ? `data.${prop}` : prop;
      return String(getNested(payload, resolved) ?? '');
    })
    .join('');

  const digest = crypto
    .createHash('sha256')
    .update(`${concatenatedValues}${String(payload.timestamp)}${secret}`)
    .digest('hex');

  return {
    ...payload,
    signature: {
      properties,
      checksum: uppercase ? digest.toUpperCase() : digest,
    },
  };
}

interface MockDbState {
  order: WebhookOrderRecord;
  productStock: number;
  transactionId: string | null;
  revalidatedPaths: string[];
  automationCalls: Array<{ url: string; payload: Record<string, unknown> }>;
}

function createMockHarness(initialOverrides?: {
  totalPagado?: number;
  estadoPago?: string;
  initialStock?: number;
  itemQty?: number;
  secret?: string;
  makeWebhookUrl?: string;
}) {
  const totalPagado = initialOverrides?.totalPagado ?? 50000;
  const itemQty = initialOverrides?.itemQty ?? 2;

  const state: MockDbState = {
    order: {
      id: ORDER_ID,
      cliente_nombre: 'Ana Prueba',
      cliente_email: 'ana@example.com',
      cliente_telefono: '3001234567',
      ciudad: 'Bogotá (Bogotá D.C.)',
      direccion_envio: 'Calle 10 # 20-30',
      notas_entrega: null,
      total_productos: totalPagado,
      costo_envio: 0,
      total_pagado: totalPagado,
      estado_pago: initialOverrides?.estadoPago ?? 'pendiente',
      items: [
        {
          producto_id: PRODUCT_ID,
          cantidad: itemQty,
          precio_unitario: totalPagado / itemQty,
          aroma: 'Lavanda',
          variacion_nombre: null,
          variacion_imagen: null,
          producto: {
            id: PRODUCT_ID,
            nombre: 'Vela Artesanal Lavanda',
            slug: 'vela-artesanal-lavanda',
            aroma: 'Lavanda',
            stock: initialOverrides?.initialStock ?? 10,
          },
        },
      ],
    },
    productStock: initialOverrides?.initialStock ?? 10,
    transactionId: null,
    revalidatedPaths: [],
    automationCalls: [],
  };

  // Serialize transaction execution like PostgreSQL row-level locking on Pedido
  let txLock: Promise<void> = Promise.resolve();

  const deps: WompiWebhookDependencies = {
    findOrderById: async (orderId: string) => {
      // Yield to event loop so concurrent calls both read the initial snapshot before entering $transaction
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (orderId !== state.order.id) return null;
      return {
        ...state.order,
        items: state.order.items.map((item) => ({
          ...item,
          producto: { ...item.producto, stock: state.productStock },
        })),
      };
    },
    runTransaction: async <T>(fn: (tx: WebhookTransactionClient) => Promise<T>): Promise<T> => {
      let releaseLock!: () => void;
      const previous = txLock;
      txLock = new Promise<void>((resolve) => {
        releaseLock = resolve;
      });

      await previous;
      try {
        return await fn({
          markOrderPaidIfNotPaid: async (orderId, transactionId) => {
            if (orderId === state.order.id && state.order.estado_pago !== 'pagado') {
              state.order.estado_pago = 'pagado';
              state.transactionId = transactionId;
              return 1;
            }
            return 0;
          },
          findProductById: async (productId) => {
            if (productId !== PRODUCT_ID) return null;
            return {
              id: PRODUCT_ID,
              nombre: 'Vela Artesanal Lavanda',
              stock: state.productStock,
            };
          },
          updateProductStock: async (productId, stock) => {
            if (productId === PRODUCT_ID) {
              state.productStock = stock;
            }
          },
        });
      } finally {
        releaseLock();
      }
    },
    markOrderFailedIfNotPaid: async (orderId, transactionId) => {
      if (orderId === state.order.id && state.order.estado_pago !== 'pagado') {
        state.order.estado_pago = 'fallido';
        state.transactionId = transactionId;
        return 1;
      }
      return 0;
    },
    revalidatePath: (path: string) => {
      state.revalidatedPaths.push(path);
    },
    notifyAutomation: async (url, payload) => {
      state.automationCalls.push({ url, payload });
      return { ok: true, statusText: 'OK' };
    },
    env: {
      WOMPI_EVENTS_SECRET:
        initialOverrides && 'secret' in initialOverrides ? initialOverrides.secret : WEBHOOK_SECRET,
      MAKE_WEBHOOK_URL: initialOverrides?.makeWebhookUrl ?? 'https://hook.example.com/make',
    },
  };

  return { state, deps };
}

describe('processWompiWebhook hardening and atomic idempotency', () => {
  it('accepts valid APPROVED webhook (lowercase and uppercase hex), marks order pagado, decrements stock once, revalidates, and notifies Make', async () => {
    const { state, deps } = createMockHarness({ totalPagado: 50000, initialStock: 10, itemQty: 2 });
    const ts = 1735450000;

    const payload = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-valid-1',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 5000000,
            currency: 'COP',
          },
        },
        timestamp: ts,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'],
      WEBHOOK_SECRET,
      true // uppercase hex checksum should also be accepted
    );

    const res = await processWompiWebhook(payload, deps);

    assert.equal(res.status, 200);
    assert.equal(state.order.estado_pago, 'pagado');
    assert.equal(state.transactionId, 'tx-valid-1');
    assert.equal(state.productStock, 8);
    assert.deepEqual(state.revalidatedPaths, [
      '/',
      '/catalogo',
      '/personalizadas',
      '/productos/vela-artesanal-lavanda',
    ]);
    assert.equal(state.automationCalls.length, 1);
  });

  it('rejects underpayment (100 cents USD for 50,000 COP order) with HTTP 400 and does NOT mark order pagado or decrement stock', async () => {
    const { state, deps } = createMockHarness({ totalPagado: 50000, initialStock: 10, itemQty: 2 });
    const ts = 1735450001;

    const underpay = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-1',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 100,
            currency: 'USD',
          },
        },
        timestamp: ts,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const res = await processWompiWebhook(underpay, deps);

    assert.equal(res.status, 400);
    assert.equal(state.order.estado_pago, 'pendiente');
    assert.equal(state.productStock, 10);
    assert.equal(state.revalidatedPaths.length, 0);
    assert.equal(state.automationCalls.length, 0);
  });

  it('rejects wrong currency (USD) even when amount_in_cents matches numeric total', async () => {
    const { state, deps } = createMockHarness({ totalPagado: 50000, initialStock: 10, itemQty: 2 });
    const ts = 1735450002;

    const wrongCurrency = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-usd',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 5000000,
            currency: 'USD',
          },
        },
        timestamp: ts,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const res = await processWompiWebhook(wrongCurrency, deps);

    assert.equal(res.status, 400);
    assert.equal(state.order.estado_pago, 'pendiente');
    assert.equal(state.productStock, 10);
  });

  it('rejects empty signature.properties and omitted amount_in_cents/currency with HTTP 400', async () => {
    const { state, deps } = createMockHarness({ totalPagado: 50000, initialStock: 10, itemQty: 2 });
    const ts = 1735450003;

    const emptyProps = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-2',
            reference: ORDER_ID,
            status: 'APPROVED',
          },
        },
        timestamp: ts,
      },
      []
    );

    const res = await processWompiWebhook(emptyProps, deps);

    assert.equal(res.status, 400);
    assert.equal(state.order.estado_pago, 'pendiente');
    assert.equal(state.productStock, 10);
  });

  it('rejects missing required signature.properties with HTTP 401 even when amount_in_cents and currency are present', async () => {
    const { state, deps } = createMockHarness({ totalPagado: 50000, initialStock: 10, itemQty: 2 });
    const ts = 1735450004;

    for (const incompleteProps of [
      [],
      ['transaction.id', 'transaction.status'],
      ['transaction.id', 'transaction.amount_in_cents'],
      ['transaction.status', 'transaction.amount_in_cents'],
    ]) {
      const payload = signPayload(
        {
          event: 'transaction.updated',
          data: {
            transaction: {
              id: 'tx-incomplete-props',
              reference: ORDER_ID,
              status: 'APPROVED',
              amount_in_cents: 5000000,
              currency: 'COP',
            },
          },
          timestamp: ts,
        },
        incompleteProps
      );

      const res = await processWompiWebhook(payload, deps);
      assert.equal(res.status, 401);
      assert.equal(state.order.estado_pago, 'pendiente');
      assert.equal(state.productStock, 10);
    }
  });

  it('rejects invalid, odd-length, or non-hex checksums with HTTP 401 without throwing', async () => {
    const { state, deps } = createMockHarness({ totalPagado: 50000, initialStock: 10, itemQty: 2 });
    const ts = 1735450005;

    const badChecksums = [
      '',
      'abc', // odd length
      'z'.repeat(64), // non-hex of length 64
      '0'.repeat(64), // valid hex, wrong digest
      'deadbeef', // short hex
    ];

    for (const checksum of badChecksums) {
      const res = await processWompiWebhook(
        {
          event: 'transaction.updated',
          data: {
            transaction: {
              id: 'tx-bad-sig',
              reference: ORDER_ID,
              status: 'APPROVED',
              amount_in_cents: 5000000,
              currency: 'COP',
            },
          },
          timestamp: ts,
          signature: {
            properties: ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'],
            checksum,
          },
        },
        deps
      );

      assert.equal(res.status, 401);
      assert.equal(state.order.estado_pago, 'pendiente');
      assert.equal(state.productStock, 10);
    }
  });

  it('deduplicates concurrent duplicate valid APPROVED webhooks so qty=2 decrements stock by 2 (not 4)', async () => {
    const { state, deps } = createMockHarness({ totalPagado: 50000, initialStock: 10, itemQty: 2 });
    const ts = 1735450006;

    const validPayload = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-concurrent-1',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 5000000,
            currency: 'COP',
          },
        },
        timestamp: ts,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const [res1, res2] = await Promise.all([
      processWompiWebhook(validPayload, deps),
      processWompiWebhook(validPayload, deps),
    ]);

    assert.equal(res1.status, 200);
    assert.equal(res2.status, 200);
    assert.equal(state.order.estado_pago, 'pagado');
    // Stock must decrease by 2 (10 -> 8), never by 4 (10 -> 6)
    assert.equal(state.productStock, 8);
    // Revalidation and Make automation must execute only once
    assert.equal(state.revalidatedPaths.length, 4);
    assert.equal(state.automationCalls.length, 1);
  });

  it('prevents late DECLINED/VOIDED/ERROR events from reverting an already pagado order', async () => {
    const { state, deps } = createMockHarness({
      totalPagado: 50000,
      estadoPago: 'pagado',
      initialStock: 8,
      itemQty: 2,
    });
    const ts = 1735450007;

    for (const status of ['DECLINED', 'VOIDED', 'ERROR']) {
      const payload = signPayload(
        {
          event: 'transaction.updated',
          data: {
            transaction: {
              id: `tx-late-${status.toLowerCase()}`,
              reference: ORDER_ID,
              status,
              amount_in_cents: 5000000,
              currency: 'COP',
            },
          },
          timestamp: ts,
        },
        ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
      );

      const res = await processWompiWebhook(payload, deps);
      assert.equal(res.status, 200);
      assert.equal(state.order.estado_pago, 'pagado');
      assert.equal(state.productStock, 8);
    }
  });

  it('marks a pendiente order as fallido on DECLINED webhook', async () => {
    const { state, deps } = createMockHarness({
      totalPagado: 50000,
      estadoPago: 'pendiente',
      initialStock: 10,
      itemQty: 2,
    });
    const ts = 1735450008;

    const payload = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-declined',
            reference: ORDER_ID,
            status: 'DECLINED',
            amount_in_cents: 5000000,
            currency: 'COP',
          },
        },
        timestamp: ts,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const res = await processWompiWebhook(payload, deps);
    assert.equal(res.status, 200);
    assert.equal(state.order.estado_pago, 'fallido');
    assert.equal(state.transactionId, 'tx-declined');
    assert.equal(state.productStock, 10);
  });

  it('ignores non-transaction.updated events with HTTP 200', async () => {
    const { state, deps } = createMockHarness();

    const res = await processWompiWebhook(
      {
        event: 'nequi_token.updated',
        data: { token: { id: 'tok_123' } },
      },
      deps
    );

    assert.equal(res.status, 200);
    assert.equal(state.order.estado_pago, 'pendiente');
  });
});
