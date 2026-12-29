import sanitizeHtml from 'sanitize-html';

export const ALLOWED_DESCRIPTION_TAGS = [
  'p',
  'ul',
  'ol',
  'li',
  'small',
  'strong',
  'b',
  'em',
  'i',
  'br',
] as const;

export const PRODUCT_DESCRIPTION_SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [...ALLOWED_DESCRIPTION_TAGS],
  allowedAttributes: {},
  allowedSchemes: [],
  disallowedTagsMode: 'discard',
};

/**
 * Sanitizes product description HTML using a strict allowlist of formatting tags
 * styled by the storefront, stripping all attributes, scripts, styles, and event handlers.
 */
export function sanitizeProductDescriptionHtml(input: string | null | undefined): string {
  if (!input) return '';
  return sanitizeHtml(input, PRODUCT_DESCRIPTION_SANITIZE_OPTIONS).trim();
}
