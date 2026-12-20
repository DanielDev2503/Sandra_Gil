'use client';

import { useEffect } from 'react';
import { trackPurchase, type AnalyticsItem } from '@/lib/analytics';

interface PurchaseTrackerProps {
  orderId: string;
  value: number;
  shipping: number;
  items: AnalyticsItem[];
}

export default function PurchaseTracker({
  orderId,
  value,
  shipping,
  items,
}: PurchaseTrackerProps) {
  useEffect(() => {
    trackPurchase({ orderId, value, shipping, items });
  }, [orderId, value, shipping, items]);

  return null;
}
