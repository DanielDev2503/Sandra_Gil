import { describe, it, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_AUTOMATION_TIMEOUT_MS,
  processWompiWebhook,
  sendAutomationWebhook,
  type UpdatedProductStock,
  type WebhookOrderRecord,
  type WebhookTransactionClient,
  type WompiWebhookDependencies,
} from '../lib/wompi-webhook';

const WEBHOOK_SECRET = 'test_events_secret_12345';
const ORDER_ID = '44444444-4444-4444-8444-444444444444';
const PRODUCT_ID = '11111111-1111-4111-8111-111111111111';
const MAKE_SECRET_URL = 'https://hook.make.com/make-secret-token-xyz';

function getNested(obj: Record<string, unknown>, pathKey: string): unknown {
  return pathKey.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && Object.prototype.hasOwnProperty.call(acc, part)) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj);
}

function signPayload(
  payload: Record<string, unknown>,
  properties: string[],
  secret = WEBHOOK_SECRET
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
      checksum: digest,
    },
  };
}

function createDeferredHarness(overrides?: {
  makeWebhookUrl?: string;
  estadoPago?: string;
  initialStock?: number;
  itemQty?: number;
}) {
  const totalPagado = 50000;
  const itemQty = overrides?.itemQty ?? 2;
  let productStock = overrides?.initialStock ?? 10;
  const revalidatedPaths: string[] = [];

  const order: WebhookOrderRecord = {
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
    estado_pago: overrides?.estadoPago ?? 'pendiente',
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
          stock: productStock,
        },
      },
    ],
  };

  const deps: WompiWebhookDependencies = {
    findOrderById: async (targetId) => (targetId === order.id ? order : null),
    runTransaction: async <T>(fn: (tx: WebhookTransactionClient) => Promise<T>): Promise<T> =>
      fn({
        markOrderPaidIfNotPaid: async (targetId) => {
          if (targetId === order.id && order.estado_pago !== 'pagado') {
            order.estado_pago = 'pagado';
            return 1;
          }
          return 0;
        },
        decrementProductStocks: async (decrements) => {
          const updated: UpdatedProductStock[] = [];
          for (const { productId, quantity } of decrements) {
            if (productId === PRODUCT_ID) {
              productStock = Math.max(0, productStock - quantity);
              updated.push({
                id: PRODUCT_ID,
                nombre: 'Vela Artesanal Lavanda',
                stock: productStock,
              });
            }
          }
          return updated;
        },
      }),
    markOrderFailedIfNotPaid: async (targetId) => {
      if (targetId === order.id && order.estado_pago !== 'pagado') {
        order.estado_pago = 'fallido';
        return 1;
      }
      return 0;
    },
    revalidatePath: (revalPath) => {
      revalidatedPaths.push(revalPath);
    },
    notifyAutomation: (url, payload) => sendAutomationWebhook(url, payload, { timeoutMs: 2000 }),
    env: {
      WOMPI_EVENTS_SECRET: WEBHOOK_SECRET,
      MAKE_WEBHOOK_URL: overrides?.makeWebhookUrl,
    },
  };

  return {
    deps,
    order,
    revalidatedPaths,
    getProductStock: () => productStock,
  };
}

function mockConsoleErrors(t: TestContext): string[] {
  const logs: string[] = [];
  t.mock.method(console, 'error', (...args: unknown[]) => {
    logs.push(args.map((arg) => String(arg)).join(' '));
  });
  return logs;
}

describe('Wompi webhook deferred automation delivery with after() and timeout', () => {
  it('returns HTTP 200 immediately after DB commit and revalidation, then delivers exact outboundPayload via after()', async () => {
    const receivedRequests: Array<{
      url: string;
      method: string | undefined;
      contentType: string | undefined;
      hasAbortSignal: boolean;
      body: Record<string, unknown>;
    }> = [];

    const mockFetch: typeof fetch = async (input, init) => {
      const headers = new Headers(init?.headers);
      receivedRequests.push({
        url: String(input),
        method: init?.method,
        contentType: headers.get('content-type') ?? undefined,
        hasAbortSignal: init?.signal instanceof AbortSignal,
        body: JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>,
      });
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        statusText: 'OK',
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const scheduledTasks: Array<() => void | Promise<void>> = [];
    const { deps, order, revalidatedPaths, getProductStock } = createDeferredHarness({
      makeWebhookUrl: MAKE_SECRET_URL,
    });

    deps.scheduleAfter = (task) => {
      scheduledTasks.push(task);
    };
    deps.notifyAutomation = (url, payload) =>
      sendAutomationWebhook(url, payload, { timeoutMs: 2000, fetchImpl: mockFetch });

    const payload = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-deferred-1',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 5000000,
            currency: 'COP',
          },
        },
        timestamp: 1735450300,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const startedAt = performance.now();
    const res = await processWompiWebhook(payload, deps);
    const elapsedMs = performance.now() - startedAt;

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { success: true });
    assert.ok(elapsedMs < 500, `Expected fast response (<500ms), got ${elapsedMs.toFixed(1)}ms`);
    assert.equal(order.estado_pago, 'pagado');
    assert.equal(getProductStock(), 8);
    assert.equal(revalidatedPaths.length, 6);
    assert.equal(scheduledTasks.length, 1);
    assert.equal(receivedRequests.length, 0, 'Outbound POST must not execute before after() runs');

    await scheduledTasks[0]();

    assert.equal(receivedRequests.length, 1);
    assert.equal(receivedRequests[0].url, MAKE_SECRET_URL);
    assert.equal(receivedRequests[0].method, 'POST');
    assert.equal(receivedRequests[0].contentType, 'application/json');
    assert.equal(receivedRequests[0].hasAbortSignal, true);

    const sent = receivedRequests[0].body as {
      evento: string;
      pedido: {
        id: string;
        cliente: { nombre: string; email: string; telefono: string };
        envio: { ciudad: string; direccion: string; notas: string | null };
        valores: { productos: number; envio: number; total: number };
        pagos: { proveedor: string; transaccion_id: string; fecha_pago: string };
        items: Array<Record<string, unknown>>;
      };
    };

    assert.equal(sent.evento, 'pedido_pagado');
    assert.equal(sent.pedido.id, ORDER_ID);
    assert.deepEqual(sent.pedido.cliente, {
      nombre: 'Ana Prueba',
      email: 'ana@example.com',
      telefono: '3001234567',
    });
    assert.deepEqual(sent.pedido.envio, {
      ciudad: 'Bogotá (Bogotá D.C.)',
      direccion: 'Calle 10 # 20-30',
      notas: null,
    });
    assert.deepEqual(sent.pedido.valores, {
      productos: 50000,
      envio: 0,
      total: 50000,
    });
    assert.equal(sent.pedido.pagos.proveedor, 'wompi');
    assert.equal(sent.pedido.pagos.transaccion_id, 'tx-deferred-1');
    assert.ok(!Number.isNaN(Date.parse(sent.pedido.pagos.fecha_pago)));
    assert.deepEqual(sent.pedido.items, [
      {
        id: PRODUCT_ID,
        nombre: 'Vela Artesanal Lavanda',
        aroma: 'Lavanda',
        cantidad: 2,
        precio_unitario: 25000,
        subtotal: 50000,
        variacion_nombre: null,
        variacion_imagen: null,
      },
    ]);
  });

  it('aborts hung Make.com requests at the configured timeout and logs a PII/secret-free timeout error', async (t) => {
    const hungFetch: typeof fetch = (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        const signal = init?.signal;
        if (!signal) {
          return;
        }
        if (signal.aborted) {
          reject(signal.reason);
          return;
        }
        // Keep the event loop alive like an open TCP socket until AbortSignal.timeout aborts it
        const keepAlive = setTimeout(() => {}, 10_000);
        signal.addEventListener(
          'abort',
          () => {
            clearTimeout(keepAlive);
            reject(signal.reason);
          },
          { once: true }
        );
      });

    const errorLogs = mockConsoleErrors(t);
    const scheduledTasks: Array<() => void | Promise<void>> = [];
    const { deps } = createDeferredHarness({
      makeWebhookUrl: MAKE_SECRET_URL,
    });

    deps.scheduleAfter = (task) => {
      scheduledTasks.push(task);
    };
    deps.notifyAutomation = (url, payload) =>
      sendAutomationWebhook(url, payload, { timeoutMs: 120, fetchImpl: hungFetch });

    const payload = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-hung-1',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 5000000,
            currency: 'COP',
          },
        },
        timestamp: 1735450301,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const responseStart = performance.now();
    const res = await processWompiWebhook(payload, deps);
    const responseMs = performance.now() - responseStart;

    assert.equal(res.status, 200);
    assert.ok(responseMs < 500, `Webhook response should not wait for hung server (${responseMs}ms)`);
    assert.equal(scheduledTasks.length, 1);

    const afterStart = performance.now();
    await scheduledTasks[0]();
    const afterMs = performance.now() - afterStart;

    assert.ok(afterMs >= 90 && afterMs < 1500, `Expected abort near 120ms, took ${afterMs.toFixed(1)}ms`);
    assert.ok(
      errorLogs.some((line) => line.includes('Timeout') && line.includes(ORDER_ID)),
      `Expected timeout log with orderId, got: ${JSON.stringify(errorLogs)}`
    );

    for (const line of errorLogs) {
      assert.ok(!line.includes('ana@example.com'), 'Must not log customer email');
      assert.ok(!line.includes('Ana Prueba'), 'Must not log customer name');
      assert.ok(!line.includes('3001234567'), 'Must not log customer phone');
      assert.ok(!line.includes('make-secret-token-xyz'), 'Must not log webhook URL secret');
    }
  });

  it('catches and logs non-2xx responses and network errors inside after() without leaking PII/secrets', async (t) => {
    const errorLogs = mockConsoleErrors(t);
    const scheduledTasks: Array<() => void | Promise<void>> = [];
    const { deps } = createDeferredHarness({
      makeWebhookUrl: MAKE_SECRET_URL,
    });

    deps.scheduleAfter = (task) => scheduledTasks.push(task);
    deps.notifyAutomation = (url, payload) =>
      sendAutomationWebhook(url, payload, {
        timeoutMs: 1000,
        fetchImpl: async () =>
          new Response('upstream down', { status: 503, statusText: 'Service Unavailable' }),
      });

    const payload = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-503',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 5000000,
            currency: 'COP',
          },
        },
        timestamp: 1735450302,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const res = await processWompiWebhook(payload, deps);
    assert.equal(res.status, 200);
    assert.equal(scheduledTasks.length, 1);

    await scheduledTasks[0]();

    assert.ok(
      errorLogs.some(
        (line) => line.includes(ORDER_ID) && line.includes('503') && line.includes('Service Unavailable')
      ),
      `Expected 503 status log with orderId, got: ${JSON.stringify(errorLogs)}`
    );

    for (const line of errorLogs) {
      assert.ok(!line.includes('ana@example.com'));
      assert.ok(!line.includes('make-secret-token-xyz'));
    }

    errorLogs.length = 0;
    const netTasks: Array<() => void | Promise<void>> = [];
    const netHarness = createDeferredHarness({
      makeWebhookUrl: 'https://hook.make.com/secret-token-should-not-leak',
    });
    netHarness.deps.scheduleAfter = (task) => netTasks.push(task);
    netHarness.deps.notifyAutomation = async () => {
      const err = new TypeError('fetch failed for https://hook.make.com/secret-token-should-not-leak');
      (err as TypeError & { cause?: { code: string } }).cause = { code: 'ECONNREFUSED' };
      throw err;
    };

    const netPayload = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-net-err',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 5000000,
            currency: 'COP',
          },
        },
        timestamp: 1735450303,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const netRes = await processWompiWebhook(netPayload, netHarness.deps);
    assert.equal(netRes.status, 200);
    await netTasks[0]();

    assert.ok(
      errorLogs.some((line) => line.includes(ORDER_ID) && line.includes('ECONNREFUSED')),
      `Expected network error log with orderId and code, got: ${JSON.stringify(errorLogs)}`
    );
    for (const line of errorLogs) {
      assert.ok(!line.includes('secret-token-should-not-leak'));
      assert.ok(!line.includes('ana@example.com'));
    }
  });

  it('skips scheduling after() when MAKE_WEBHOOK_URL is unset or when the order is already pagado (duplicate APPROVED)', async () => {
    // 1. MAKE_WEBHOOK_URL unset
    const scheduledUnset: Array<() => void | Promise<void>> = [];
    const harnessUnset = createDeferredHarness({ makeWebhookUrl: undefined });
    harnessUnset.deps.scheduleAfter = (task) => scheduledUnset.push(task);

    const payload1 = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-no-url',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 5000000,
            currency: 'COP',
          },
        },
        timestamp: 1735450304,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const res1 = await processWompiWebhook(payload1, harnessUnset.deps);
    assert.equal(res1.status, 200);
    assert.equal(scheduledUnset.length, 0);

    // 2. Duplicate APPROVED webhook on already paid order
    const scheduledDup: Array<() => void | Promise<void>> = [];
    const harnessDup = createDeferredHarness({
      makeWebhookUrl: MAKE_SECRET_URL,
    });
    harnessDup.deps.scheduleAfter = (task) => scheduledDup.push(task);

    const payload2 = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-dup-1',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 5000000,
            currency: 'COP',
          },
        },
        timestamp: 1735450305,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const first = await processWompiWebhook(payload2, harnessDup.deps);
    const second = await processWompiWebhook(payload2, harnessDup.deps);

    assert.equal(first.status, 200);
    assert.equal(second.status, 200);
    assert.equal(harnessDup.getProductStock(), 8);
    assert.equal(scheduledDup.length, 1, 'Duplicate APPROVED must not schedule a second Make.com callback');
  });

  it('regression: does not await notifyAutomation inline and route.ts wires Next.js after() with bounded timeout', async () => {
    assert.equal(DEFAULT_AUTOMATION_TIMEOUT_MS, 5000);

    let releaseSlowFetch!: () => void;
    const slowFetchPending = new Promise<void>((resolve) => {
      releaseSlowFetch = resolve;
    });

    const { deps } = createDeferredHarness({
      makeWebhookUrl: 'https://hook.example.com/slow',
    });
    deps.notifyAutomation = async () => {
      await slowFetchPending;
      return { ok: true, status: 200, statusText: 'OK' };
    };

    const payload = signPayload(
      {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: 'tx-no-inline-await',
            reference: ORDER_ID,
            status: 'APPROVED',
            amount_in_cents: 5000000,
            currency: 'COP',
          },
        },
        timestamp: 1735450306,
      },
      ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
    );

    const start = performance.now();
    const res = await processWompiWebhook(payload, deps);
    const elapsed = performance.now() - start;

    releaseSlowFetch();
    await slowFetchPending;
    await new Promise((resolve) => setImmediate(resolve));

    assert.equal(res.status, 200);
    assert.ok(elapsed < 500, `processWompiWebhook awaited notifyAutomation inline (${elapsed.toFixed(1)}ms)`);

    const routeSource = fs.readFileSync(
      path.join(process.cwd(), 'app/api/webhooks/wompi/route.ts'),
      'utf8'
    );
    assert.match(routeSource, /import\s*\{[^}]*\bafter\b[^}]*\}\s*from\s*['"]next\/server['"]/);
    assert.match(routeSource, /scheduleAfter\s*:\s*after\b/);
    assert.match(routeSource, /sendAutomationWebhook\(/);
    assert.doesNotMatch(routeSource, /await\s+fetch\(/);
  });
});
