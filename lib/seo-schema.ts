import { formatSupabaseUrl } from '@/lib/image-url';

export const SITE_URL = 'https://sandragilvelas.com';

export interface SeoProductInput {
  nombre: string;
  slug: string;
  descripcion?: string | null;
  precio?: number | null;
  imagen?: string | null;
}

export function truncateAtWord(text: string | null | undefined, maxLen = 140): string {
  if (!text) return '';
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLen) return normalized;
  const slice = normalized.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 60 ? slice.slice(0, lastSpace) : slice;
  return `${cut}…`;
}

export function buildProductJsonLd(
  product: SeoProductInput,
  fallbackDescription?: string
) {
  const rawImg = formatSupabaseUrl(product.imagen);
  const imageUrl = rawImg.startsWith('http') ? rawImg : `${SITE_URL}${rawImg}`;
  const productUrl = `${SITE_URL}/productos/${product.slug}`;
  const description =
    truncateAtWord(product.descripcion, 220) ||
    fallbackDescription ||
    `Vela artesanal ${product.nombre} elaborada a mano en Bogotá con 100% cera de soya natural.`;

  const baseProduct: Record<string, unknown> = {
    '@type': 'Product',
    name: product.nombre,
    description,
    image: imageUrl,
    url: productUrl,
    brand: {
      '@type': 'Brand',
      name: 'Sandra Gil',
    },
    material: '100% Cera de Soya Natural',
  };

  if (typeof product.precio === 'number' && product.precio > 0) {
    baseProduct.offers = {
      '@type': 'Offer',
      price: product.precio,
      priceCurrency: 'COP',
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      url: productUrl,
      seller: {
        '@type': 'Organization',
        name: 'Sandra Gil Velas Artesanales',
      },
      shippingDetails: [
        {
          '@type': 'OfferShippingDetails',
          shippingRate: {
            '@type': 'MonetaryAmount',
            value: 0,
            currency: 'COP',
          },
          shippingDestination: {
            '@type': 'DefinedRegion',
            addressCountry: 'CO',
            addressRegion: ['Bogotá D.C.', 'Cundinamarca'],
          },
        },
        {
          '@type': 'OfferShippingDetails',
          shippingRate: {
            '@type': 'MonetaryAmount',
            value: 9000,
            currency: 'COP',
          },
          shippingDestination: {
            '@type': 'DefinedRegion',
            addressCountry: 'CO',
          },
        },
      ],
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'CO',
        returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
        merchantReturnLink: `${SITE_URL}/legal/politica-de-devoluciones`,
      },
    };
  }

  return baseProduct;
}
