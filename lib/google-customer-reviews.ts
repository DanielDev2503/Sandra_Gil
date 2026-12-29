export const GOOGLE_CUSTOMER_REVIEWS_MERCHANT_ID = 5860719569;

export interface GoogleCustomerReviewsProduct {
  gtin: string;
}

export interface GoogleCustomerReviewsOptInInput {
  orderId: string;
  email: string;
  deliveryCountry?: string;
  estimatedDeliveryDate: string;
  products?: GoogleCustomerReviewsProduct[];
}

export interface GoogleCustomerReviewsOptInConfig {
  merchant_id: number;
  order_id: string;
  email: string;
  delivery_country: string;
  estimated_delivery_date: string;
  products?: GoogleCustomerReviewsProduct[];
}

const INLINE_SCRIPT_ESCAPE_MAP: Record<string, string> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

/**
 * Serializes a value as JSON safe for interpolation inside an HTML <script> tag.
 * Escapes <, >, &, U+2028, and U+2029 so closing </script> sequences or HTML comments
 * cannot break out of the inline script element during HTML parsing.
 */
export function escapeInlineScriptJson(value: unknown): string {
  const json = JSON.stringify(value);
  if (json === undefined) {
    return 'undefined';
  }
  return json.replace(/[<>&\u2028\u2029]/g, (char) => INLINE_SCRIPT_ESCAPE_MAP[char]);
}

export function buildGoogleCustomerReviewsOptInConfig({
  orderId,
  email,
  deliveryCountry = 'CO',
  estimatedDeliveryDate,
  products,
}: GoogleCustomerReviewsOptInInput): GoogleCustomerReviewsOptInConfig {
  return {
    merchant_id: GOOGLE_CUSTOMER_REVIEWS_MERCHANT_ID,
    order_id: orderId,
    email,
    delivery_country: deliveryCountry,
    estimated_delivery_date: estimatedDeliveryDate,
    ...(products && products.length > 0 ? { products } : {}),
  };
}

export function buildGoogleCustomerReviewsOptInScript(
  input: GoogleCustomerReviewsOptInInput
): string {
  const serializedConfig = escapeInlineScriptJson(
    buildGoogleCustomerReviewsOptInConfig(input)
  );

  return `
    window.renderOptIn = function() {
      if (window.gapi && typeof window.gapi.load === 'function') {
        window.gapi.load('surveyoptin', function() {
          if (window.gapi && window.gapi.surveyoptin) {
            window.gapi.surveyoptin.render(${serializedConfig});
          }
        });
      }
    };
  `;
}
