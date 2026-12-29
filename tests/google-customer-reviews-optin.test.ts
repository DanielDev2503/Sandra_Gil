import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  GOOGLE_CUSTOMER_REVIEWS_MERCHANT_ID,
  buildGoogleCustomerReviewsOptInScript,
  escapeInlineScriptJson,
} from '../lib/google-customer-reviews';

const BREAKOUT_MARKER = '</script><span data-security-marker=optin-breakout>marker</span>';

describe('escapeInlineScriptJson', () => {
  it('escapes <, >, &, U+2028, and U+2029 while preserving JSON round-trip', () => {
    const payload = {
      email: `customer@example.com${BREAKOUT_MARKER}`,
      note: 'A < B > C & D\u2028E\u2029F',
    };

    const serialized = escapeInlineScriptJson(payload);

    assert.equal(serialized.includes('<'), false);
    assert.equal(serialized.includes('>'), false);
    assert.equal(serialized.includes('&'), false);
    assert.equal(serialized.includes('\u2028'), false);
    assert.equal(serialized.includes('\u2029'), false);

    assert.equal(serialized.includes('\\u003c/script\\u003e'), true);
    assert.equal(serialized.includes('\\u0026'), true);
    assert.equal(serialized.includes('\\u2028'), true);
    assert.equal(serialized.includes('\\u2029'), true);

    assert.deepEqual(JSON.parse(serialized), payload);
  });
});

describe('buildGoogleCustomerReviewsOptInScript', () => {
  it('prevents inline script breakout when email, orderId, deliveryCountry, estimatedDeliveryDate, or products contain </script>', () => {
    const maliciousEmail = `customer@example.com${BREAKOUT_MARKER}`;
    const maliciousOrderId = `order-marker-1${BREAKOUT_MARKER}`;
    const maliciousCountry = `CO${BREAKOUT_MARKER}`;
    const maliciousDate = `2026-12-31${BREAKOUT_MARKER}`;
    const maliciousGtin = `7701234567890${BREAKOUT_MARKER}`;

    const scriptHtml = buildGoogleCustomerReviewsOptInScript({
      orderId: maliciousOrderId,
      email: maliciousEmail,
      deliveryCountry: maliciousCountry,
      estimatedDeliveryDate: maliciousDate,
      products: [{ gtin: maliciousGtin }],
    });

    const renderedHtml = renderToStaticMarkup(
      React.createElement('script', {
        dangerouslySetInnerHTML: { __html: scriptHtml },
      })
    );

    // Exactly one opening <script> and one closing </script> tag in rendered SSR HTML
    assert.equal(renderedHtml.startsWith('<script>'), true);
    assert.equal(renderedHtml.endsWith('</script>'), true);
    const innerScriptContent = renderedHtml.slice('<script>'.length, -'</script>'.length);

    assert.equal(innerScriptContent.includes('</script>'), false);
    assert.equal(innerScriptContent.includes(BREAKOUT_MARKER), false);
    assert.equal(innerScriptContent.includes('<'), false);
    assert.equal(innerScriptContent.includes('\\u003c/script\\u003e'), true);

    // Verify JavaScript runtime still decodes escaped characters cleanly for gapi.surveyoptin.render
    let renderedConfig: Record<string, unknown> | null = null;
    const sandboxWindow: {
      renderOptIn?: () => void;
      gapi: {
        load: (moduleName: string, cb: () => void) => void;
        surveyoptin: { render: (cfg: Record<string, unknown>) => void };
      };
    } = {
      gapi: {
        load: (moduleName, cb) => {
          assert.equal(moduleName, 'surveyoptin');
          cb();
        },
        surveyoptin: {
          render: (cfg) => {
            renderedConfig = cfg;
          },
        },
      },
    };

    vm.runInNewContext(innerScriptContent, { window: sandboxWindow });
    assert.equal(typeof sandboxWindow.renderOptIn, 'function');
    sandboxWindow.renderOptIn!();

    assert.deepEqual(JSON.parse(JSON.stringify(renderedConfig)), {
      merchant_id: GOOGLE_CUSTOMER_REVIEWS_MERCHANT_ID,
      order_id: maliciousOrderId,
      email: maliciousEmail,
      delivery_country: maliciousCountry,
      estimated_delivery_date: maliciousDate,
      products: [{ gtin: maliciousGtin }],
    });
  });

  it('omits products key when products array is empty or omitted', () => {
    const scriptHtml = buildGoogleCustomerReviewsOptInScript({
      orderId: 'order-123',
      email: 'cliente@example.com',
      estimatedDeliveryDate: '2026-12-31',
      products: [],
    });

    assert.equal(scriptHtml.includes('"products"'), false);
    assert.equal(scriptHtml.includes('"delivery_country":"CO"'), true);
    assert.equal(scriptHtml.includes('"email":"cliente@example.com"'), true);
  });
});
