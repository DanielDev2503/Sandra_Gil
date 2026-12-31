export interface QueuedGaEvent {
  name: string;
  params: Record<string, unknown>;
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    ttq?: {
      track: (event: string, params?: Record<string, unknown>) => void;
    };
    __sgGaQueue?: QueuedGaEvent[];
    __sgGaConfigured?: boolean;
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

function sendGtagEvent(name: string, params: Record<string, unknown>): void {
  if (!canTrack()) return;
  if (window.__sgGaConfigured && typeof window.gtag === 'function') {
    window.gtag('event', name, params);
    return;
  }
  if (!Array.isArray(window.__sgGaQueue)) {
    window.__sgGaQueue = [];
  }
  window.__sgGaQueue.push({ name, params });
}

function toGaItem(item: AnalyticsItem, fallbackQuantity = 1) {
  return {
    item_id: item.id,
    item_name: item.name,
    item_category: item.category || 'Velas Artesanales',
    item_variant: item.aroma || undefined,
    price: item.price ?? 0,
    quantity: item.quantity ?? fallbackQuantity,
  };
}

export function trackViewItem(item: AnalyticsItem): void {
  if (!canTrack()) return;
  const value = item.price ?? 0;

  sendGtagEvent('view_item', {
    currency: 'COP',
    value,
    items: [toGaItem(item, 1)],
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

export function trackViewItemList(listName: string, items: AnalyticsItem[]): void {
  if (!canTrack() || items.length === 0) return;

  sendGtagEvent('view_item_list', {
    item_list_name: listName,
    items: items.slice(0, 20).map((item) => toGaItem(item, 1)),
  });
}

export function trackSelectItem(listName: string, item: AnalyticsItem): void {
  if (!canTrack()) return;

  sendGtagEvent('select_item', {
    item_list_name: listName,
    items: [toGaItem(item, 1)],
  });
}

export function trackAddToCart(item: AnalyticsItem): void {
  if (!canTrack()) return;
  const quantity = item.quantity ?? 1;
  const unitPrice = item.price ?? 0;
  const value = unitPrice * quantity;

  sendGtagEvent('add_to_cart', {
    currency: 'COP',
    value,
    items: [toGaItem({ ...item, price: unitPrice, quantity })],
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

export function trackRemoveFromCart(item: AnalyticsItem): void {
  if (!canTrack()) return;
  const quantity = item.quantity ?? 1;
  const unitPrice = item.price ?? 0;

  sendGtagEvent('remove_from_cart', {
    currency: 'COP',
    value: unitPrice * quantity,
    items: [toGaItem({ ...item, price: unitPrice, quantity })],
  });
}

export function trackViewCart(value: number, items: AnalyticsItem[]): void {
  if (!canTrack() || items.length === 0) return;

  sendGtagEvent('view_cart', {
    currency: 'COP',
    value,
    items: items.map((item) => toGaItem(item)),
  });
}

export function trackBeginCheckout(params: {
  value: number;
  itemCount: number;
  items: AnalyticsItem[];
}): void {
  if (!canTrack()) return;

  sendGtagEvent('begin_checkout', {
    currency: 'COP',
    value: params.value,
    items: params.items.map((item) => toGaItem(item)),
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

export function trackAddShippingInfo(params: {
  value: number;
  shippingTier: string;
  shippingCost: number;
  city: string;
  items: AnalyticsItem[];
}): void {
  if (!canTrack()) return;

  sendGtagEvent('add_shipping_info', {
    currency: 'COP',
    value: params.value,
    shipping_tier: params.shippingTier,
    shipping: params.shippingCost,
    city: params.city,
    items: params.items.map((item) => toGaItem(item)),
  });
}

export function trackAddPaymentInfo(params: {
  value: number;
  paymentType: string;
  items: AnalyticsItem[];
}): void {
  if (!canTrack()) return;

  sendGtagEvent('add_payment_info', {
    currency: 'COP',
    value: params.value,
    payment_type: params.paymentType,
    items: params.items.map((item) => toGaItem(item)),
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

  sendGtagEvent('purchase', {
    transaction_id: params.orderId,
    currency: 'COP',
    value: params.value,
    shipping: params.shipping,
    items: params.items.map((item) => toGaItem(item)),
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

export function trackWhatsAppClick(
  context: string,
  productName?: string,
  estimatedValue?: number
): void {
  if (!canTrack()) return;

  const leadValue =
    typeof estimatedValue === 'number' && estimatedValue > 0
      ? estimatedValue
      : 35000;

  sendGtagEvent('whatsapp_quote_click', {
    context,
    product_name: productName || undefined,
    currency: 'COP',
    value: leadValue,
  });

  sendGtagEvent('generate_lead', {
    currency: 'COP',
    value: leadValue,
    lead_source: context,
    item_name: productName || undefined,
  });

  window.fbq?.('trackCustom', 'WhatsAppQuoteClick', {
    context,
    product_name: productName || undefined,
    value: leadValue,
    currency: 'COP',
  });

  window.ttq?.track('Contact', {
    description: productName ? `${context}: ${productName}` : context,
    value: leadValue,
    currency: 'COP',
  });
}

export function trackAromaSelect(
  aroma: string,
  context: string,
  productName?: string
): void {
  if (!canTrack()) return;

  sendGtagEvent('aroma_select', {
    aroma,
    context,
    product_name: productName || undefined,
  });
}

export function trackQuizStep(step: string, choice: string): void {
  if (!canTrack()) return;

  sendGtagEvent('quiz_step', {
    step,
    choice,
  });
}

export function trackQuizComplete(
  occasion: string,
  family: string,
  budget: string
): void {
  if (!canTrack()) return;

  sendGtagEvent('quiz_complete', {
    occasion,
    family,
    budget,
  });
}

export function trackCtaIntent(ctaName: string, destination: string): void {
  if (!canTrack()) return;

  sendGtagEvent('cta_intent_click', {
    cta_name: ctaName,
    destination,
  });
}

export function trackSearch(searchTerm: string, resultsCount: number): void {
  if (!canTrack()) return;
  const term = searchTerm.trim();
  if (!term) return;

  sendGtagEvent('search', {
    search_term: term,
    results_count: resultsCount,
  });
}
