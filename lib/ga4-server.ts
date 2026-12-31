import type { WebhookOrderRecord } from '@/lib/wompi-webhook';

export interface Ga4ServerPurchaseResult {
  ok: boolean;
  skipped?: boolean;
  status?: number;
  error?: string;
}

const DEFAULT_GA4_MEASUREMENT_ID = 'G-62E9CZZ461';
const MP_TIMEOUT_MS = 5000;

export async function sendGa4ServerPurchase(
  order: WebhookOrderRecord,
  transactionId: string,
  options?: {
    measurementId?: string;
    apiSecret?: string;
    fetchImpl?: typeof fetch;
  }
): Promise<Ga4ServerPurchaseResult> {
  const measurementId =
    options?.measurementId?.trim() ||
    process.env.NEXT_PUBLIC_GA_ID?.trim() ||
    DEFAULT_GA4_MEASUREMENT_ID;
  const apiSecret =
    options?.apiSecret?.trim() ||
    process.env.GA4_MEASUREMENT_PROTOCOL_SECRET?.trim() ||
    '';

  if (!apiSecret) {
    return { ok: false, skipped: true };
  }

  const fetchImpl = options?.fetchImpl ?? fetch;
  const endpoint = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(
    measurementId
  )}&api_secret=${encodeURIComponent(apiSecret)}`;

  const payload = {
    client_id: order.id,
    events: [
      {
        name: 'purchase',
        params: {
          transaction_id: order.id,
          currency: 'COP',
          value: order.total_pagado,
          shipping: order.costo_envio,
          payment_type: 'wompi',
          wompi_transaction_id: transactionId,
          engagement_time_msec: 100,
          items: order.items.map((item) => ({
            item_id: item.producto_id,
            item_name: item.producto?.nombre || 'Producto Sandra Gil',
            item_variant: item.aroma ?? item.producto?.aroma ?? undefined,
            price: item.precio_unitario,
            quantity: item.cantidad,
          })),
        },
      },
    ],
  };

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(MP_TIMEOUT_MS),
    });

    await response.body?.cancel().catch(() => {});

    return {
      ok: response.ok,
      status: response.status,
    };
  } catch (err: unknown) {
    const name = err instanceof Error ? err.name : 'UnknownError';
    return { ok: false, error: name };
  }
}
