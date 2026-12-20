declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    ttq?: {
      track: (event: string, params?: Record<string, unknown>) => void;
    };
  }
}

export interface AnalyticsItem {
  id: string;
  name: string;
  category?: string;
  price?: number;
  quantity?: number;
  aroma?: string;
}

function canTrack(): boolean {
  return typeof window !== 'undefined';
}

export function trackViewItem(item: AnalyticsItem): void {
  if (!canTrack()) return;
  const value = item.price ?? 0;

  window.gtag?.('event', 'view_item', {
    currency: 'COP',
    value,
    items: [
      {
        item_id: item.id,
        item_name: item.name,
        item_category: item.category || 'Velas Artesanales',
        price: value,
        quantity: 1,
      },
    ],
  });

  window.fbq?.('track', 'ViewContent', {
    content_ids: [item.id],
    content_name: item.name,
    content_category: item.category || 'Velas Artesanales',
    content_type: 'product',
    value,
    currency: 'COP',
  });

  window.ttq?.track('ViewContent', {
    content_id: item.id,
    content_name: item.name,
    content_type: 'product',
    value,
    currency: 'COP',
  });
}

export function trackAddToCart(item: AnalyticsItem): void {
  if (!canTrack()) return;
  const quantity = item.quantity ?? 1;
  const unitPrice = item.price ?? 0;
  const value = unitPrice * quantity;

  window.gtag?.('event', 'add_to_cart', {
    currency: 'COP',
    value,
    items: [
      {
        item_id: item.id,
        item_name: item.name,
        item_category: item.category || 'Velas Artesanales',
        item_variant: item.aroma || undefined,
        price: unitPrice,
        quantity,
      },
    ],
  });

  window.fbq?.('track', 'AddToCart', {
    content_ids: [item.id],
    content_name: item.name,
    content_type: 'product',
    value,
    currency: 'COP',
  });

  window.ttq?.track('AddToCart', {
    content_id: item.id,
    content_name: item.name,
    content_type: 'product',
    quantity,
    value,
    currency: 'COP',
  });
}

export function trackBeginCheckout(params: {
  value: number;
  itemCount: number;
  items: AnalyticsItem[];
}): void {
  if (!canTrack()) return;

  window.gtag?.('event', 'begin_checkout', {
    currency: 'COP',
    value: params.value,
    items: params.items.map((item) => ({
      item_id: item.id,
      item_name: item.name,
      item_variant: item.aroma || undefined,
      price: item.price ?? 0,
      quantity: item.quantity ?? 1,
    })),
  });

  window.fbq?.('track', 'InitiateCheckout', {
    content_ids: params.items.map((i) => i.id),
    num_items: params.itemCount,
    value: params.value,
    currency: 'COP',
  });

  window.ttq?.track('InitiateCheckout', {
    value: params.value,
    currency: 'COP',
    quantity: params.itemCount,
  });
}

export function trackPurchase(params: {
  orderId: string;
  value: number;
  shipping: number;
  items: AnalyticsItem[];
}): void {
  if (!canTrack() || !params.orderId) return;

  const dedupKey = `sg_purchase_${params.orderId}`;
  try {
    if (window.sessionStorage.getItem(dedupKey) === '1') return;
    window.sessionStorage.setItem(dedupKey, '1');
  } catch {
    // sessionStorage unavailable; proceed without throwing
  }

  window.gtag?.('event', 'purchase', {
    transaction_id: params.orderId,
    currency: 'COP',
    value: params.value,
    shipping: params.shipping,
    items: params.items.map((item) => ({
      item_id: item.id,
      item_name: item.name,
      item_variant: item.aroma || undefined,
      price: item.price ?? 0,
      quantity: item.quantity ?? 1,
    })),
  });

  window.fbq?.('track', 'Purchase', {
    content_ids: params.items.map((i) => i.id),
    content_type: 'product',
    value: params.value,
    currency: 'COP',
    order_id: params.orderId,
  });

  window.ttq?.track('CompletePayment', {
    content_id: params.orderId,
    value: params.value,
    currency: 'COP',
  });
}

export function trackWhatsAppClick(context: string, productName?: string): void {
  if (!canTrack()) return;

  window.gtag?.('event', 'whatsapp_quote_click', {
    context,
    product_name: productName || undefined,
  });

  window.fbq?.('trackCustom', 'WhatsAppQuoteClick', {
    context,
    product_name: productName || undefined,
  });

  window.ttq?.track('Contact', {
    description: productName ? `${context}: ${productName}` : context,
  });
}
