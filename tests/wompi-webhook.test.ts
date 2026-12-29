import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  aggregateStockDecrements,
  decrementProductStocksBatch,
  processWompiWebhook,
  type RawQueryExecutor,
  type StockDecrementItem,
  type UpdatedProductStock,
  type WebhookOrderItem,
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

interface MockProductRecord {
  id: string;
  nombre: string;
  slug: string | null;
  aroma: string | null;
  stock: number;
}

interface MockDbState {
  order: WebhookOrderRecord;
  products: Map<string, MockProductRecord>;
  productStock: number;
  transactionId: string | null;
  revalidatedPaths: Array<{ path: string; type?: 'layout' | 'page' }>;
  automationCalls: Array<{ url: string; payload: Record<string, unknown> }>;
  txQueryCount: number;
  decrementCalls: StockDecrementItem[][];
}

function createMockHarness(initialOverrides?: {
  orderId?: string;
  totalPagado?: number;
  estadoPago?: string;
  initialStock?: number;
  itemQty?: number;
  products?: MockProductRecord[];
  items?: WebhookOrderItem[];
  secret?: string;
  makeWebhookUrl?: string;
  queryLatencyMs?: number;
}) {
  const orderId = initialOverrides?.orderId ?? ORDER_ID;
  const totalPagado = initialOverrides?.totalPagado ?? 50000;
  const itemQty = initialOverrides?.itemQty ?? 2;
  const defaultProduct: MockProductRecord = {
    id: PRODUCT_ID,
    nombre: 'Vela Artesanal Lavanda',
    slug: 'vela-artesanal-lavanda',
    aroma: 'Lavanda',
    stock: initialOverrides?.initialStock ?? 10,
  };

  const productList = initialOverrides?.products ?? [defaultProduct];
  const products = new Map<string, MockProductRecord>(
    productList.map((product) => [product.id, { ...product }])
  );

  const items: WebhookOrderItem[] = initialOverrides?.items ?? [
    {
      producto_id: PRODUCT_ID,
      cantidad: itemQty,
      precio_unitario: totalPagado / itemQty,
      aroma: 'Lavanda',
      variacion_nombre: null,
      variacion_imagen: null,
      producto: { ...defaultProduct },
    },
  ];

  const state: MockDbState = {
    order: {
      id: orderId,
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
      items,
    },
    products,
    get productStock() {
      return products.get(PRODUCT_ID)?.stock ?? 0;
    },
    set productStock(value: number) {
      const product = products.get(PRODUCT_ID);
      if (product) {
        product.stock = value;
      }
    },
    transactionId: null,
    revalidatedPaths: [],
    automationCalls: [],
    txQueryCount: 0,
    decrementCalls: [],
  };

  const simulateQueryLatency = async () => {
    if (initialOverrides?.queryLatencyMs && initialOverrides.queryLatencyMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, initialOverrides.queryLatencyMs));
    }
  };

  // Serialize transaction execution like PostgreSQL row-level locking on Pedido
  let txLock: Promise<void> = Promise.resolve();

  const deps: WompiWebhookDependencies = {
    findOrderById: async (targetOrderId: string) => {
      // Yield to event loop so concurrent calls both read the initial snapshot before entering $transaction
      await new Promise((resolve) => setTimeout(resolve, 5));
      if (targetOrderId !== state.order.id) return null;
      return {
        ...state.order,
        items: state.order.items.map((item) => ({
          ...item,
          producto: {
            ...item.producto,
            stock: state.products.get(item.producto_id)?.stock ?? item.producto.stock,
          },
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
          markOrderPaidIfNotPaid: async (targetOrderId, transactionId) => {
            state.txQueryCount += 1;
            await simulateQueryLatency();
            if (targetOrderId === state.order.id && state.order.estado_pago !== 'pagado') {
              state.order.estado_pago = 'pagado';
              state.transactionId = transactionId;
              return 1;
            }
            return 0;
          },
          decrementProductStocks: async (decrements) => {
            state.txQueryCount += 1;
            state.decrementCalls.push(decrements.map((item) => ({ ...item })));
            await simulateQueryLatency();

            const updated: UpdatedProductStock[] = [];
            for (const { productId, quantity } of decrements) {
              const product = state.products.get(productId);
              if (!product) continue;
              product.stock = Math.max(0, product.stock - quantity);
              updated.push({
                id: product.id,
                nombre: product.nombre,
                stock: product.stock,
              });
            }
            return updated;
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
    revalidatePath: (path: string, type?: 'layout' | 'page') => {
      state.revalidatedPaths.push({ path, type });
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
      { path: '/', type: undefined },
      { path: '/catalogo', type: undefined },
      { path: '/catalogo/[categoria]', type: 'page' },
      { path: '/personalizadas', type: undefined },
      { path: '/recordatorios', type: undefined },
      { path: '/productos/vela-artesanal-lavanda', type: undefined },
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
    assert.equal(state.revalidatedPaths.length, 6);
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

describe('Wompi webhook batched stock decrements', () => {
  it('aggregateStockDecrements sums duplicate producto_id entries, filters non-positive quantities, and sorts deterministically', () => {
    const result = aggregateStockDecrements([
      { producto_id: 'prod-c', cantidad: 2 },
      { producto_id: 'prod-a', cantidad: 1 },
      { producto_id: 'prod-c', cantidad: 3 },
      { producto_id: 'prod-zero', cantidad: 0 },
      { producto_id: 'prod-neg', cantidad: -4 },
      { producto_id: 'prod-b', cantidad: 5 },
      { producto_id: 'prod-a', cantidad: 2 },
      { producto_id: 'prod-cancel', cantidad: 2 },
      { producto_id: 'prod-cancel', cantidad: -2 },
    ]);

    assert.deepEqual(result, [
      { productId: 'prod-a', quantity: 3 },
      { productId: 'prod-b', quantity: 5 },
      { productId: 'prod-c', quantity: 5 },
    ]);
  });

  it('decrementProductStocksBatch skips $queryRaw when decrements list is empty', async () => {
    let calls = 0;
    const mockTx: RawQueryExecutor = {
      $queryRaw: async <T = unknown>() => {
        calls += 1;
        return [] as T;
      },
    };

    const result = await decrementProductStocksBatch(mockTx, []);
    assert.deepEqual(result, []);
    assert.equal(calls, 0);
  });

  it('decrementProductStocksBatch executes one parameterized PostgreSQL UNNEST bulk update with GREATEST(0, ...) and updatedAt = NOW()', async () => {
    let capturedSql = '';
    let capturedValues: unknown[] = [];
    let calls = 0;

    const mockTx: RawQueryExecutor = {
      $queryRaw: async <T = unknown>(query: TemplateStringsArray, ...values: unknown[]) => {
        calls += 1;
        capturedSql = query.join('?');
        capturedValues = values;
        return [
          { id: 'prod-1', nombre: 'Vela A', stock: 7 },
          { id: 'prod-2', nombre: 'Vela B', stock: 0 },
        ] as T;
      },
    };

    const updated = await decrementProductStocksBatch(mockTx, [
      { productId: 'prod-1', quantity: 3 },
      { productId: 'prod-2', quantity: 10 },
    ]);

    assert.equal(calls, 1);
    assert.match(capturedSql, /UPDATE\s+"Producto"\s+AS\s+p/i);
    assert.match(capturedSql, /"stock"\s*=\s*GREATEST\(0,\s*p\."stock"\s*-\s*v\.qty\)/i);
    assert.match(capturedSql, /"updatedAt"\s*=\s*NOW\(\)/i);
    assert.match(capturedSql, /FROM\s+UNNEST\(\?::text\[\],\s*\?::int\[\]\)\s+AS\s+v\(id,\s*qty\)/i);
    assert.match(capturedSql, /WHERE\s+p\."id"\s*=\s*v\.id/i);
    assert.match(capturedSql, /RETURNING\s+p\."id",\s*p\."nombre",\s*p\."stock"/i);
    assert.deepEqual(capturedValues, [
      ['prod-1', 'prod-2'],
      [3, 10],
    ]);
    assert.deepEqual(updated, [
      { id: 'prod-1', nombre: 'Vela A', stock: 7 },
      { id: 'prod-2', nombre: 'Vela B', stock: 0 },
    ]);
  });

  it('aggregates duplicate producto_id lines (different aromas/variations) into a single decrement and executes at most 2 transaction queries', async () => {
    const product: MockProductRecord = {
      id: PRODUCT_ID,
      nombre: 'Vela Artesanal Lavanda',
      slug: 'vela-artesanal-lavanda',
      aroma: 'Lavanda',
      stock: 10,
    };

    const { state, deps } = createMockHarness({
      totalPagado: 150000,
      products: [product],
      items: [
        {
          producto_id: PRODUCT_ID,
          cantidad: 2,
          precio_unitario: 25000,
          aroma: 'Lavanda',
          variacion_nombre: 'Frasco Ámbar',
          variacion_imagen: null,
          producto: product,
        },
        {
          producto_id: PRODUCT_ID,
          cantidad: 3,
          precio_unitario: 25000,
          aroma: 'Vainilla',
          variacion_nombre: 'Frasco Blanco',
          variacion_imagen: null,
          producto: product,
        },
        {
          producto_id: PRODUCT_ID,
          cantidad: 1,
          precio_unitario: 25000,
          aroma: 'Eucalipto',
          variacion_nombre: null,
          variacion_imagen: null,
          producto: product,
        },
      ],
    });

    const payload = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-dup-lines',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 15000000,
            currency: 'COP',
          },
        },
        timestamp: 1735450100,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const res = await processWompiWebhook(payload, deps);

    assert.equal(res.status, 200);
    assert.equal(state.products.get(PRODUCT_ID)?.stock, 4); // 10 - (2 + 3 + 1)
    assert.equal(state.txQueryCount, 2);
    assert.deepEqual(state.decrementCalls, [[{ productId: PRODUCT_ID, quantity: 6 }]]);
  });

  it('clamps stock at 0 when summed quantities exceed available stock and skips missing products', async () => {
    const prodLow: MockProductRecord = {
      id: 'prod-01',
      nombre: 'Vela Poca Existencia',
      slug: 'vela-poca-existencia',
      aroma: 'Canela',
      stock: 3,
    };
    const prodOk: MockProductRecord = {
      id: 'prod-02',
      nombre: 'Vela Disponible',
      slug: 'vela-disponible',
      aroma: 'Rosas',
      stock: 12,
    };
    const prodMissing: MockProductRecord = {
      id: 'prod-missing',
      nombre: 'Vela Eliminada',
      slug: 'vela-eliminada',
      aroma: null,
      stock: 5,
    };

    const { state, deps } = createMockHarness({
      totalPagado: 100000,
      products: [prodLow, prodOk], // prod-missing intentionally absent from DB
      items: [
        {
          producto_id: prodOk.id,
          cantidad: 4,
          precio_unitario: 10000,
          aroma: 'Rosas',
          variacion_nombre: null,
          variacion_imagen: null,
          producto: prodOk,
        },
        {
          producto_id: prodLow.id,
          cantidad: 2,
          precio_unitario: 10000,
          aroma: 'Canela',
          variacion_nombre: 'Pequeña',
          variacion_imagen: null,
          producto: prodLow,
        },
        {
          producto_id: prodLow.id,
          cantidad: 3,
          precio_unitario: 10000,
          aroma: 'Canela',
          variacion_nombre: 'Grande',
          variacion_imagen: null,
          producto: prodLow,
        },
        {
          producto_id: prodMissing.id,
          cantidad: 1,
          precio_unitario: 10000,
          aroma: null,
          variacion_nombre: null,
          variacion_imagen: null,
          producto: prodMissing,
        },
      ],
    });

    const payload = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-clamp-missing',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 10000000,
            currency: 'COP',
          },
        },
        timestamp: 1735450101,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const res = await processWompiWebhook(payload, deps);

    assert.equal(res.status, 200);
    assert.equal(state.products.get('prod-01')?.stock, 0); // clamped from 3 - 5 -> 0
    assert.equal(state.products.get('prod-02')?.stock, 8); // 12 - 4 -> 8
    assert.equal(state.txQueryCount, 2);
    // Deterministic ascending order by productId
    assert.deepEqual(state.decrementCalls, [
      [
        { productId: 'prod-01', quantity: 5 },
        { productId: 'prod-02', quantity: 4 },
        { productId: 'prod-missing', quantity: 1 },
      ],
    ]);
  });

  it('skips stock query when order has no positive-quantity items, leaving only 1 transaction query', async () => {
    const { state, deps } = createMockHarness({
      totalPagado: 50000,
      items: [],
    });

    const payload = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-empty-items',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 5000000,
            currency: 'COP',
          },
        },
        timestamp: 1735450102,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const res = await processWompiWebhook(payload, deps);

    assert.equal(res.status, 200);
    assert.equal(state.order.estado_pago, 'pagado');
    assert.equal(state.txQueryCount, 1);
    assert.equal(state.decrementCalls.length, 0);
  });

  it('executes at most 2 transaction queries for 1, 5, 10, and 20 item orders under max: 2 pool limits', async () => {
    const itemCounts = [1, 5, 10, 20];
    const maxPoolConnections = 2;
    let activeConnections = 0;
    const waiters: Array<() => void> = [];

    const acquireConnection = async () => {
      if (activeConnections >= maxPoolConnections) {
        await new Promise<void>((resolve) => waiters.push(resolve));
      }
      activeConnections += 1;
    };

    const releaseConnection = () => {
      activeConnections -= 1;
      const next = waiters.shift();
      if (next) next();
    };

    for (const count of itemCounts) {
      const products: MockProductRecord[] = Array.from({ length: count }, (_, idx) => ({
        id: `prod-${String(count - idx).padStart(2, '0')}`, // intentionally unsorted input
        nombre: `Vela ${idx + 1}`,
        slug: `vela-${idx + 1}`,
        aroma: 'Lavanda',
        stock: 20,
      }));

      const items: WebhookOrderItem[] = products.map((product, idx) => ({
        producto_id: product.id,
        cantidad: (idx % 3) + 1,
        precio_unitario: 10000,
        aroma: 'Lavanda',
        variacion_nombre: null,
        variacion_imagen: null,
        producto: product,
      }));

      const totalPagado = items.reduce((sum, item) => sum + item.cantidad * item.precio_unitario, 0);
      const { state, deps } = createMockHarness({
        orderId: `order-${count}`,
        totalPagado,
        products,
        items,
        queryLatencyMs: 2,
      });

      const originalRunTransaction = deps.runTransaction;
      deps.runTransaction = async (fn) => {
        await acquireConnection();
        try {
          return await originalRunTransaction(fn);
        } finally {
          releaseConnection();
        }
      };

      const payload = signPayload(
        {
          event: 'transaction.updated',
          data: {
            transaction: {
              id: `tx-batch-${count}`,
              reference: `order-${count}`,
              status: 'APPROVED',
              amount_in_cents: Math.round(totalPagado * 100),
              currency: 'COP',
            },
          },
          timestamp: 1735450200 + count,
        },
        ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
      );

      const res = await processWompiWebhook(payload, deps);

      assert.equal(res.status, 200);
      assert.equal(state.txQueryCount, 2, `Expected 2 tx queries for ${count} items`);
      assert.equal(state.decrementCalls.length, 1);

      // Verify deterministic ascending sort order of productIds
      const sentIds = state.decrementCalls[0].map((d) => d.productId);
      const sortedIds = [...sentIds].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
      assert.deepEqual(sentIds, sortedIds);

      // Verify exact stock decrement for every product
      for (const item of items) {
        assert.equal(
          state.products.get(item.producto_id)?.stock,
          20 - item.cantidad,
          `Stock mismatch for ${item.producto_id}`
        );
      }
    }
  });
});
