'use client';

import Script from 'next/script';
import { useEffect } from 'react';
import {
  buildGoogleCustomerReviewsOptInConfig,
  buildGoogleCustomerReviewsOptInScript,
  type GoogleCustomerReviewsOptInInput,
} from '@/lib/google-customer-reviews';

declare global {
  interface Window {
    gapi?: {
      load: (module: string, callback: () => void) => void;
      surveyoptin?: {
        render: (config: {
          merchant_id: number;
          order_id: string;
          email: string;
          delivery_country: string;
          estimated_delivery_date: string;
          products?: Array<{ gtin: string }>;
          opt_in_style?: 'CENTER_DIALOG' | 'BOTTOM_RIGHT_DIALOG' | 'BOTTOM_LEFT_DIALOG' | 'TOP_RIGHT_DIALOG' | 'TOP_LEFT_DIALOG' | 'BOTTOM_TRAY';
        }) => void;
      };
    };
    renderOptIn?: () => void;
  }
}

type GoogleCustomerReviewsOptInProps = GoogleCustomerReviewsOptInInput;

export default function GoogleCustomerReviewsOptIn({
  orderId,
  email,
  deliveryCountry = 'CO',
  estimatedDeliveryDate,
  products,
}: GoogleCustomerReviewsOptInProps) {
  const serializedProducts = products ? JSON.stringify(products) : '';

  useEffect(() => {
    const config = buildGoogleCustomerReviewsOptInConfig({
      orderId,
      email,
      deliveryCountry,
      estimatedDeliveryDate,
      products,
    });

    // Definir la función global requerida por Google platform.js (?onload=renderOptIn)
    window.renderOptIn = function () {
      if (window.gapi && typeof window.gapi.load === 'function') {
        window.gapi.load('surveyoptin', function () {
          if (window.gapi?.surveyoptin) {
            window.gapi.surveyoptin.render(config);
          }
        });
      }
    };

    // Si la librería gapi de Google ya cargó previamente en la ventana, invocar la función directamente
    if (window.gapi && typeof window.gapi.load === 'function') {
      window.renderOptIn();
    }
  }, [orderId, email, deliveryCountry, estimatedDeliveryDate, serializedProducts, products]);

  const inlineScriptHtml = buildGoogleCustomerReviewsOptInScript({
    orderId,
    email,
    deliveryCountry,
    estimatedDeliveryDate,
    products,
  });

  return (
    <>
      {/* Declaración inicial inline de window.renderOptIn para el crawler y ejecución inmediata */}
      <script
        dangerouslySetInnerHTML={{
          __html: inlineScriptHtml,
        }}
      />
      {/* Script oficial de Google APIs con callback renderOptIn */}
      <Script
        src="https://apis.google.com/js/platform.js?onload=renderOptIn"
        strategy="afterInteractive"
      />
    </>
  );
}
