import crypto from 'crypto';
import { z } from 'zod';

export const REQUIRED_SIGNATURE_PROPERTIES = [
  'transaction.id',
  'transaction.status',
  'transaction.amount_in_cents',
] as const;

const HEX_SHA256_REGEX = /^[0-9a-f]{64}$/;
const EXPECTED_CURRENCY = 'COP';
export const DEFAULT_AUTOMATION_TIMEOUT_MS = 5000;

export const WompiWebhookSchema = z.object({
  event: z.literal('transaction.updated'),
  data: z.object({
    transaction: z.object({
      id: z.string().min(1),
      reference: z.string().min(1),
      status: z.string().min(1), // 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR'
      amount_in_cents: z.number().int().positive(),
      currency: z.string().min(1),
    }),
  }),
  timestamp: z.number(),
  signature: z.object({
    properties: z.array(z.string()),
    checksum: z.string(),
  }),
});

export interface WebhookOrderProduct {
  id: string;
  nombre: string;
  slug: string | null;
  aroma: string | null;
  stock: number;
}

export interface WebhookOrderItem {
  producto_id: string;
  cantidad: number;
  precio_unitario: number;
  aroma: string | null;
  variacion_nombre: string | null;
  variacion_imagen: string | null;
  producto: WebhookOrderProduct;
}

export interface WebhookOrderRecord {
  id: string;
  cliente_nombre: string;
  cliente_email: string;
  cliente_telefono: string;
  ciudad: string;
  direccion_envio: string;
  notas_entrega: string | null;
  total_productos: number;
  costo_envio: number;
  total_pagado: number;
  estado_pago: string;
  items: WebhookOrderItem[];
}

export interface StockDecrementItem {
  productId: string;
  quantity: number;
}

export interface UpdatedProductStock {
  id: string;
  nombre: string;
  stock: number;
}

export interface RawQueryExecutor {
  $queryRaw<T = unknown>(query: TemplateStringsArray, ...values: unknown[]): Promise<T>;
}

export interface WebhookTransactionClient {
  markOrderPaidIfNotPaid: (orderId: string, transactionId: string) => Promise<number>;
  decrementProductStocks: (decrements: StockDecrementItem[]) => Promise<UpdatedProductStock[]>;
}

export function aggregateStockDecrements(
  items: ReadonlyArray<{ producto_id: string; cantidad: number }>
): StockDecrementItem[] {
  const quantitiesByProduct = new Map<string, number>();

  for (const item of items) {
    if (!Number.isFinite(item.cantidad)) continue;
    const current = quantitiesByProduct.get(item.producto_id) ?? 0;
    quantitiesByProduct.set(item.producto_id, current + item.cantidad);
  }

  return Array.from(quantitiesByProduct.entries())
    .filter(([, quantity]) => quantity > 0)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([productId, quantity]) => ({ productId, quantity }));
}

export async function decrementProductStocksBatch(
  tx: RawQueryExecutor,
  decrements: StockDecrementItem[]
): Promise<UpdatedProductStock[]> {
  if (decrements.length === 0) {
    return [];
  }

  const productIds = decrements.map((item) => item.productId);
  const quantities = decrements.map((item) => item.quantity);

  return tx.$queryRaw<UpdatedProductStock[]>`
    UPDATE "Producto" AS p
    SET
      "stock" = GREATEST(0, p."stock" - v.qty),
      "updatedAt" = NOW()
    FROM UNNEST(${productIds}::text[], ${quantities}::int[]) AS v(id, qty)
    WHERE p."id" = v.id
    RETURNING p."id", p."nombre", p."stock"
  `;
}

export interface AutomationWebhookResponse {
  ok: boolean;
  status?: number;
  statusText: string;
}

export interface SendAutomationWebhookOptions {
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export async function sendAutomationWebhook(
  url: string,
  payload: Record<string, unknown>,
  options?: SendAutomationWebhookOptions
): Promise<AutomationWebhookResponse> {
  const timeoutMs = options?.timeoutMs ?? DEFAULT_AUTOMATION_TIMEOUT_MS;
  const fetchImpl = options?.fetchImpl ?? fetch;

  const response = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });

  // Release the response stream promptly so keep-alive sockets do not linger post-response
  await response.body?.cancel().catch(() => {});

  return {
    ok: response.ok,
    status: response.status,
    statusText: response.statusText,
  };
}

function isTimeoutError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const name = (error as { name?: unknown }).name;
  return name === 'TimeoutError' || name === 'AbortError';
}

function getSafeErrorSummary(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'UnknownError';
  }
  const errObj = error as { name?: unknown; cause?: unknown };
  const name = typeof errObj.name === 'string' && errObj.name.length > 0 ? errObj.name : 'Error';
  const causeCode =
    errObj.cause &&
    typeof errObj.cause === 'object' &&
    typeof (errObj.cause as { code?: unknown }).code === 'string'
      ? (errObj.cause as { code: string }).code
      : undefined;

  return causeCode ? `${name} (${causeCode})` : name;
}

export interface WompiWebhookDependencies {
  findOrderById: (orderId: string) => Promise<WebhookOrderRecord | null>;
  runTransaction: <T>(fn: (tx: WebhookTransactionClient) => Promise<T>) => Promise<T>;
  markOrderFailedIfNotPaid: (orderId: string, transactionId: string) => Promise<number>;
  revalidatePath: (path: string, type?: 'layout' | 'page') => void;
  notifyAutomation?: (
    url: string,
    payload: Record<string, unknown>
  ) => Promise<AutomationWebhookResponse>;
  notifyGa4Purchase?: (
    order: WebhookOrderRecord,
    transactionId: string
  ) => Promise<unknown>;
  scheduleAfter?: (task: () => void | Promise<void>) => void;
  env: {
    WOMPI_EVENTS_SECRET?: string;
    MAKE_WEBHOOK_URL?: string;
  };
}

export interface WompiWebhookResult {
  status: number;
  body: Record<string, unknown>;
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && Object.prototype.hasOwnProperty.call(acc, part)) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj);
}

export function verifyWompiSignature(
  rawPayload: Record<string, unknown>,
  properties: string[],
  timestamp: number,
  checksum: string,
  webhookSecret: string
): { valid: boolean; reason?: string } {
  const hasAllRequiredProperties = REQUIRED_SIGNATURE_PROPERTIES.every((prop) =>
    properties.includes(prop)
  );

  if (!hasAllRequiredProperties) {
    return {
      valid: false,
      reason: 'Faltan propiedades obligatorias en signature.properties.',
    };
  }

  const normalizedReceived = checksum.toLowerCase();
  if (!HEX_SHA256_REGEX.test(normalizedReceived)) {
    return {
      valid: false,
      reason: 'El formato del checksum recibido es inválido.',
    };
  }

  // Concatenate the values of the properties in the order specified
  const concatenatedValues = properties
    .map((prop: string) => {
      let resolvedPath = prop;
      // Properties starting with 'transaction.' are inside 'data.transaction.'
      if (prop.startsWith('transaction.')) {
        resolvedPath = 'data.' + prop;
      }
      return String(getNestedValue(rawPayload, resolvedPath) ?? '');
    })
    .join('');

  // Checksum format: SHA-256(concatenatedValues + timestamp + webhookSecret)
  const computedChecksumRaw = `${concatenatedValues}${timestamp}${webhookSecret}`;
  const normalizedComputed = crypto
    .createHash('sha256')
    .update(computedChecksumRaw)
    .digest('hex')
    .toLowerCase();

  const receivedBuffer = Buffer.from(normalizedReceived, 'hex');
  const computedBuffer = Buffer.from(normalizedComputed, 'hex');

  if (receivedBuffer.length !== computedBuffer.length) {
    return {
      valid: false,
      reason: 'La longitud de la firma recibida no coincide con la calculada.',
    };
  }

  if (!crypto.timingSafeEqual(receivedBuffer, computedBuffer)) {
    return {
      valid: false,
      reason: 'La firma recibida no coincide con la calculada.',
    };
  }

  return { valid: true };
}

export async function processWompiWebhook(
  rawPayload: unknown,
  deps: WompiWebhookDependencies
): Promise<WompiWebhookResult> {
  if (
    rawPayload &&
    typeof rawPayload === 'object' &&
    'event' in rawPayload &&
    typeof (rawPayload as Record<string, unknown>).event === 'string' &&
    (rawPayload as Record<string, unknown>).event !== 'transaction.updated'
  ) {
    return {
      status: 200,
      body: { message: 'Evento ignorado (no es transaction.updated).' },
    };
  }

  const parseResult = WompiWebhookSchema.safeParse(rawPayload);

  if (!parseResult.success) {
    console.warn(
      '⚠️ Payload de webhook no cumple con el esquema esperado de Wompi:',
      parseResult.error.format()
    );
    return {
      status: 400,
      body: { error: 'Payload de webhook inválido.' },
    };
  }

  const payload = parseResult.data;
  const { data, timestamp, signature } = payload;
  const transaction = data.transaction;
  const orderId = transaction.reference;

  // 1. Verify Wompi Signature (MANDATORY — reject if secret is not configured)
  const webhookSecret = deps.env.WOMPI_EVENTS_SECRET;

  if (!webhookSecret) {
    console.error('❌ WOMPI_EVENTS_SECRET no está configurada. La verificación de firma es obligatoria.');
    return {
      status: 500,
      body: { error: 'Error de configuración del servidor.' },
    };
  }

  const signatureCheck = verifyWompiSignature(
    rawPayload as Record<string, unknown>,
    signature.properties,
    timestamp,
    signature.checksum,
    webhookSecret
  );

  if (!signatureCheck.valid) {
    console.error(`❌ Error de firma: ${signatureCheck.reason}`);
    return {
      status: 401,
      body: { error: 'Firma de webhook inválida.' },
    };
  }
  console.log('✅ Firma de webhook verificada exitosamente.');

  // 2. Fetch the corresponding order in the DB
  const pedido = await deps.findOrderById(orderId);

  if (!pedido) {
    console.error(`❌ Pedido con ID ${orderId} no encontrado en base de datos.`);
    return {
      status: 404,
      body: { error: 'Pedido no encontrado.' },
    };
  }

  // 3. Verify transaction amount and currency match the authoritative stored order
  const expectedAmountInCents = Math.round(pedido.total_pagado * 100);
  if (
    transaction.currency !== EXPECTED_CURRENCY ||
    transaction.amount_in_cents !== expectedAmountInCents
  ) {
    console.error(
      `❌ Discrepancia de monto/moneda para el pedido ${orderId}: recibido ${transaction.amount_in_cents} ${transaction.currency}, esperado ${expectedAmountInCents} ${EXPECTED_CURRENCY}.`
    );
    return {
      status: 400,
      body: { error: 'El monto o la moneda de la transacción no coincide con el pedido.' },
    };
  }

  // 4. Process according to Wompi transaction status
  const wompiStatus = transaction.status; // 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR'
  console.log(`📦 Estado transacción de Wompi: ${wompiStatus} para el Pedido: ${orderId}`);

  if (wompiStatus === 'APPROVED') {
    // Atomically transition order to paid and decrement stock inside a single transaction
    const transitioned = await deps.runTransaction(async (tx) => {
      const updatedCount = await tx.markOrderPaidIfNotPaid(orderId, transaction.id);

      if (updatedCount === 0) {
        return false;
      }

      // Aggregate quantities per product and decrement stock in a single bulk SQL update
      const stockDecrements = aggregateStockDecrements(pedido.items);
      if (stockDecrements.length > 0) {
        const updatedProducts = await tx.decrementProductStocks(stockDecrements);
        const requestedById = new Map(
          stockDecrements.map(({ productId, quantity }) => [productId, quantity])
        );

        for (const product of updatedProducts) {
          const decremented = requestedById.get(product.id) ?? 0;
          console.log(
            `📉 Reducido stock de "${product.nombre}" (-${decremented}): stock actual ${product.stock}`
          );
        }
      }

      return true;
    });

    if (!transitioned) {
      console.log(`ℹ️ El pedido ${orderId} ya estaba marcado como pagado.`);
      return {
        status: 200,
        body: { message: 'Pedido ya procesado.' },
      };
    }

    console.log(`🎉 Pedido ${orderId} pagado exitosamente. Inventario reducido.`);

    // Revalidar inmediatamente la caché de Vercel Edge para reflejar el nuevo stock sin esperar la expiración del ISR
    try {
      deps.revalidatePath('/');
      deps.revalidatePath('/catalogo');
      deps.revalidatePath('/catalogo/[categoria]', 'page');
      deps.revalidatePath('/personalizadas');
      deps.revalidatePath('/recordatorios');
      for (const item of pedido.items) {
        if (item.producto?.slug) {
          deps.revalidatePath(`/productos/${item.producto.slug}`);
        }
      }
      console.log('🔄 Revalidación de caché en Vercel Edge CDN completada exitosamente.');
    } catch (revalErr) {
      console.warn('⚠️ Advertencia al revalidar caché en Edge:', revalErr);
    }

    // 5. Schedule outgoing GA4 Measurement Protocol purchase hit & automation webhook after HTTP 200 response
    if (deps.notifyGa4Purchase) {
      const notifyGa4Purchase = deps.notifyGa4Purchase;
      const runGa4 = async () => {
        try {
          await notifyGa4Purchase(pedido, transaction.id);
        } catch (gaErr) {
          console.error(
            `❌ Error al enviar evento purchase a GA4 MP para el pedido ${orderId}: ${getSafeErrorSummary(gaErr)}`
          );
        }
      };

      if (deps.scheduleAfter) {
        deps.scheduleAfter(runGa4);
      } else {
        void runGa4();
      }
    }

    const makeWebhookUrl = deps.env.MAKE_WEBHOOK_URL?.trim();

    if (makeWebhookUrl && deps.notifyAutomation) {
      const notifyAutomation = deps.notifyAutomation;
      const outboundPayload = {
        evento: 'pedido_pagado',
        pedido: {
          id: pedido.id,
          cliente: {
            nombre: pedido.cliente_nombre,
            email: pedido.cliente_email,
            telefono: pedido.cliente_telefono,
          },
          envio: {
            ciudad: pedido.ciudad,
            direccion: pedido.direccion_envio,
            notas: pedido.notas_entrega,
          },
          valores: {
            productos: pedido.total_productos,
            envio: pedido.costo_envio,
            total: pedido.total_pagado,
          },
          pagos: {
            proveedor: 'wompi',
            transaccion_id: transaction.id,
            fecha_pago: new Date().toISOString(),
          },
          items: pedido.items.map((item) => ({
            id: item.producto.id,
            nombre: item.producto.nombre,
            aroma: item.aroma ?? item.producto.aroma ?? null,
            cantidad: item.cantidad,
            precio_unitario: item.precio_unitario,
            subtotal: item.precio_unitario * item.cantidad,
            variacion_nombre: item.variacion_nombre ?? null,
            variacion_imagen: item.variacion_imagen ?? null,
          })),
        },
      };

      const runAutomation = async () => {
        try {
          console.log(
            `🚀 Enviando payload de automatización a Make/Zapier para el pedido ${orderId}...`
          );
          const automationResponse = await notifyAutomation(makeWebhookUrl, outboundPayload);
          if (automationResponse.ok) {
            console.log(
              `✅ Notificación a Make/Zapier enviada correctamente para el pedido ${orderId}.`
            );
          } else {
            const statusInfo =
              typeof automationResponse.status === 'number'
                ? `HTTP ${automationResponse.status} ${automationResponse.statusText}`.trim()
                : automationResponse.statusText;
            console.error(
              `❌ Error al enviar notificación a Make/Zapier para el pedido ${orderId}: ${statusInfo}`
            );
          }
        } catch (autoErr) {
          if (isTimeoutError(autoErr)) {
            console.error(
              `⏱️ Timeout al enviar notificación a Make/Zapier para el pedido ${orderId}.`
            );
          } else {
            console.error(
              `❌ Error de red al conectar con Make/Zapier para el pedido ${orderId}: ${getSafeErrorSummary(autoErr)}`
            );
          }
        }
      };

      if (deps.scheduleAfter) {
        deps.scheduleAfter(runAutomation);
      } else {
        void runAutomation();
      }
    } else {
      console.log('📝 MAKE_WEBHOOK_URL no configurada (omitiendo disparo de automatización).');
    }
  } else if (['DECLINED', 'VOIDED', 'ERROR'].includes(wompiStatus)) {
    // Atomically mark order as failed only if it has not already been paid
    const updatedCount = await deps.markOrderFailedIfNotPaid(orderId, transaction.id);
    if (updatedCount === 0) {
      console.log(
        `ℹ️ El pedido ${orderId} ya estaba marcado como pagado; se ignora estado ${wompiStatus}.`
      );
    } else {
      console.log(`❌ Pedido ${orderId} marcado como fallido debido a estado: ${wompiStatus}`);
    }
  }

  return {
    status: 200,
    body: { success: true },
  };
}
