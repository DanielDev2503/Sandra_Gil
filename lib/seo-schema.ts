import { formatSupabaseUrl } from '@/lib/image-url';
import {
  formatProductTitle,
  getCategoryByDbTipo,
  stripHtml,
} from '@/lib/catalog-config';

export const SITE_URL = 'https://sandragilvelas.com';

const JSON_LD_ESCAPE_MAP: Record<string, string> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

export function safeJsonLdStringify(data: unknown): string {
  const json = JSON.stringify(data);
  if (json === undefined) {
    return '';
  }
  return json.replace(/[<>&\u2028\u2029]/g, (char) => JSON_LD_ESCAPE_MAP[char]);
}

export interface SeoReviewInput {
  autor?: string | null;
  nombre?: string | null;
  calificacion: number;
  comentario: string;
  creado_en?: Date | string | null;
  createdAt?: Date | string | null;
}

export interface SeoProductInput {
  id?: string | null;
  nombre: string;
  slug: string;
  descripcion?: string | null;
  precio?: number | null;
  imagen?: string | null;
  imagenes?: string[] | null;
  tipo?: string | null;
  material?: string | null;
  stock?: number | null;
  esBajoPedido?: boolean | null;
  resenas?: SeoReviewInput[] | null;
}

export function truncateAtWord(text: string | null | undefined, maxLen = 140): string {
  if (!text) return '';
  const normalized = stripHtml(text);
  if (normalized.length <= maxLen) return normalized;
  const slice = normalized.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 60 ? slice.slice(0, lastSpace) : slice;
  return `${cut}…`;
}

export const BRAND_ID = `${SITE_URL}/#brand` as const;
export const ORGANIZATION_ID = `${SITE_URL}/#organization` as const;

export const SHIPPING_POLICY_IDS = {
  bogota: `${SITE_URL}/#envio-bogota`,
  colombia: `${SITE_URL}/#envio-colombia`,
} as const;

export const RETURN_POLICY_IDS = {
  standard: `${SITE_URL}/#politica-devoluciones`,
  madeToOrder: `${SITE_URL}/#politica-devoluciones-bajo-pedido`,
} as const;

export function buildShippingDetails(includeIds = false) {
  return [
    {
      ...(includeIds ? { '@id': SHIPPING_POLICY_IDS.bogota } : {}),
      '@type': 'OfferShippingDetails',
      shippingRate: {
        '@type': 'MonetaryAmount',
        value: 0,
        currency: 'COP',
      },
      shippingDestination: {
        '@type': 'DefinedRegion',
        addressCountry: 'CO',
        addressRegion: 'DC',
      },
      deliveryTime: {
        '@type': 'ShippingDeliveryTime',
        handlingTime: {
          '@type': 'QuantitativeValue',
          minValue: 1,
          maxValue: 2,
          unitCode: 'DAY',
        },
        transitTime: {
          '@type': 'QuantitativeValue',
          minValue: 1,
          maxValue: 2,
          unitCode: 'DAY',
        },
      },
    },
    {
      ...(includeIds ? { '@id': SHIPPING_POLICY_IDS.colombia } : {}),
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
      deliveryTime: {
        '@type': 'ShippingDeliveryTime',
        handlingTime: {
          '@type': 'QuantitativeValue',
          minValue: 1,
          maxValue: 2,
          unitCode: 'DAY',
        },
        transitTime: {
          '@type': 'QuantitativeValue',
          minValue: 1,
          maxValue: 3,
          unitCode: 'DAY',
        },
      },
    },
  ];
}

export function buildMerchantReturnPolicy(esBajoPedido = false, includeId = false) {
  if (esBajoPedido) {
    return {
      ...(includeId ? { '@id': RETURN_POLICY_IDS.madeToOrder } : {}),
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'CO',
      returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
      merchantReturnLink: `${SITE_URL}/legal/politica-de-devoluciones`,
    };
  }

  return {
    ...(includeId ? { '@id': RETURN_POLICY_IDS.standard } : {}),
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'CO',
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: 5,
    returnMethod: 'https://schema.org/ReturnByMail',
    returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
    merchantReturnLink: `${SITE_URL}/legal/politica-de-devoluciones`,
  };
}

export function buildSharedCommercePolicyNodes(options?: {
  includeMadeToOrder?: boolean;
}) {
  const nodes: Record<string, unknown>[] = [
    {
      '@id': BRAND_ID,
      '@type': 'Brand',
      name: 'Sandra Gil',
    },
    ...buildShippingDetails(true),
    buildMerchantReturnPolicy(false, true),
  ];
  if (options?.includeMadeToOrder) {
    nodes.push(buildMerchantReturnPolicy(true, true));
  }
  return nodes;
}

export interface BuildProductJsonLdOptions {
  usePolicyRefs?: boolean;
}

export function buildProductJsonLd(
  product: SeoProductInput,
  fallbackDescription?: string,
  options?: BuildProductJsonLdOptions
) {
  const cleanName = formatProductTitle(product.nombre);
  const category = getCategoryByDbTipo(product.tipo);
  const candidateImages =
    product.imagenes && product.imagenes.length > 0
      ? product.imagenes
      : product.imagen
        ? [product.imagen]
        : [];
  const resolvedImages = candidateImages
    .map((img) => {
      const formatted = formatSupabaseUrl(img);
      return formatted.startsWith('http') ? formatted : `${SITE_URL}${formatted}`;
    })
    .filter(Boolean);
  const finalImages =
    resolvedImages.length > 0 ? resolvedImages : [`${SITE_URL}/logo-sandra.png`];

  const productUrl = `${SITE_URL}/productos/${product.slug}`;
  const cleanDesc = truncateAtWord(
    product.descripcion,
    options?.usePolicyRefs ? 140 : 280
  );
  const fallback =
    fallbackDescription ||
    `${cleanName} elaborado a mano en Bogotá por Sandra Gil. ${category.defaultMaterial}.`;
  const description = cleanDesc || fallback;

  const baseProduct: Record<string, unknown> = {
    '@type': 'Product',
    name: cleanName,
    description,
    image: finalImages.length === 1 ? finalImages[0] : finalImages,
    sku: product.id || product.slug,
    url: productUrl,
    brand: options?.usePolicyRefs
      ? { '@id': BRAND_ID }
      : {
          '@type': 'Brand',
          name: 'Sandra Gil',
        },
    material: product.material?.trim() || category.defaultMaterial,
  };

  if (typeof product.precio === 'number' && product.precio > 0) {
    const isMadeToOrder = Boolean(product.esBajoPedido);
    const hasStock = typeof product.stock === 'number' ? product.stock > 0 : true;
    const availability = isMadeToOrder
      ? 'https://schema.org/MadeToOrder'
      : hasStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock';

    const shippingDetails = options?.usePolicyRefs
      ? [
          { '@id': SHIPPING_POLICY_IDS.bogota },
          { '@id': SHIPPING_POLICY_IDS.colombia },
        ]
      : buildShippingDetails();

    const hasMerchantReturnPolicy = options?.usePolicyRefs
      ? {
          '@id': isMadeToOrder
            ? RETURN_POLICY_IDS.madeToOrder
            : RETURN_POLICY_IDS.standard,
        }
      : buildMerchantReturnPolicy(isMadeToOrder);

    baseProduct.offers = {
      '@type': 'Offer',
      price: product.precio,
      priceCurrency: 'COP',
      availability,
      itemCondition: 'https://schema.org/NewCondition',
      url: productUrl,
      seller: options?.usePolicyRefs
        ? { '@id': ORGANIZATION_ID }
        : {
            '@type': 'Organization',
            name: 'Sandra Gil Velas Artesanales',
          },
      shippingDetails,
      hasMerchantReturnPolicy,
    };
  }

  const resenas = Array.isArray(product.resenas) ? product.resenas : [];
  if (resenas.length > 0) {
    const promedio =
      resenas.reduce((sum, r) => sum + r.calificacion, 0) / resenas.length;

    baseProduct.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: promedio.toFixed(1),
      reviewCount: resenas.length,
      bestRating: '5',
      worstRating: '1',
    };

    baseProduct.review = resenas.map((r) => {
      const rawDate = r.createdAt || r.creado_en;
      const datePublished = rawDate
        ? new Date(rawDate).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0];

      return {
        '@type': 'Review',
        author: {
          '@type': 'Person',
          name: r.nombre || r.autor || 'Cliente verificado',
        },
        datePublished,
        reviewBody: r.comentario,
        reviewRating: {
          '@type': 'Rating',
          ratingValue: r.calificacion,
          bestRating: '5',
          worstRating: '1',
        },
      };
    });
  }

  return baseProduct;
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildFaqJsonLd(
  faqs: Array<{ pregunta: string; respuesta: string }>,
  id?: string
) {
  return {
    '@type': 'FAQPage',
    ...(id ? { '@id': id } : {}),
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.pregunta,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.respuesta,
      },
    })),
  };
}
