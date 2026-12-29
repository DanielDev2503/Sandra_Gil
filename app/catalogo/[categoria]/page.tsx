import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CatalogShell from '@/app/catalogo/CatalogShell';
import {
  CATEGORY_CONFIGS,
  getCategoryBySlug,
} from '@/lib/catalog-config';
import {
  CATALOG_PAGE_SIZE,
  getCatalogFacets,
  queryCatalogPage,
} from '@/lib/catalog-query';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildProductJsonLd,
  buildSharedCommercePolicyNodes,
  safeJsonLdStringify,
  SITE_URL,
} from '@/lib/seo-schema';

export const revalidate = 300;
export const dynamicParams = false;

interface CategoryPageProps {
  params: Promise<{ categoria: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export function generateStaticParams() {
  return CATEGORY_CONFIGS.map((cat) => ({
    categoria: cat.slug,
  }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { categoria } = await params;
  const cat = getCategoryBySlug(categoria);

  if (!cat) {
    return {
      title: 'Categoría no encontrada',
      description: 'La categoría solicitada no existe.',
    };
  }

  const canonicalUrl = `${SITE_URL}/catalogo/${cat.slug}`;

  return {
    title: cat.metaTitle,
    description: cat.metaDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${cat.metaTitle} | Sandra Gil Velas`,
      description: cat.metaDescription,
      url: canonicalUrl,
      siteName: 'Sandra Gil Velas Artesanales',
      locale: 'es_CO',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${cat.metaTitle} | Sandra Gil Velas`,
      description: cat.metaDescription,
    },
  };
}

export default async function CategoryCatalogPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { categoria } = await params;
  const cat = getCategoryBySlug(categoria);

  if (!cat) {
    notFound();
  }

  const resolvedSearchParams = (await searchParams) || {};
  const initialSearchParams = {
    tipo: cat.dbTipo,
    temporada:
      typeof resolvedSearchParams.temporada === 'string'
        ? resolvedSearchParams.temporada
        : '',
    aroma:
      typeof resolvedSearchParams.aroma === 'string'
        ? resolvedSearchParams.aroma
        : '',
    material:
      typeof resolvedSearchParams.material === 'string'
        ? resolvedSearchParams.material
        : '',
  };

  const [pageResult, facets] = await Promise.all([
    queryCatalogPage(
      {
        tipos: [cat.dbTipo],
        temporada: initialSearchParams.temporada || undefined,
        aromas: initialSearchParams.aroma ? [initialSearchParams.aroma] : undefined,
        materials: initialSearchParams.material
          ? [initialSearchParams.material]
          : undefined,
        page: 1,
        limit: CATALOG_PAGE_SIZE,
      },
      { descriptionMaxLen: 160 }
    ),
    getCatalogFacets({ lockedTipo: cat.dbTipo }),
  ]);

  const pageUrl = `${SITE_URL}/catalogo/${cat.slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      ...buildSharedCommercePolicyNodes(),
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#page`,
        name: cat.h1,
        description: cat.intro,
        url: pageUrl,
        inLanguage: 'es-CO',
        mainEntity: { '@id': `${pageUrl}#productos` },
      },
      {
        '@type': 'ItemList',
        '@id': `${pageUrl}#productos`,
        name: cat.label,
        itemListElement: pageResult.items.slice(0, 8).map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: buildProductJsonLd(
            {
              id: p.id,
              nombre: p.nombre,
              slug: p.slug,
              descripcion: p.descripcion,
              precio: p.precio,
              imagen: p.url_imagen,
              tipo: p.tipo,
              material: p.material,
              stock: p.stock,
              esBajoPedido: p.esBajoPedido,
            },
            undefined,
            { usePolicyRefs: true }
          ),
        })),
      },
      buildBreadcrumbJsonLd([
        { name: 'Inicio', url: SITE_URL },
        { name: 'Catálogo', url: `${SITE_URL}/catalogo` },
        { name: cat.label, url: pageUrl },
      ]),
      buildFaqJsonLd(cat.faqs, `${pageUrl}#faqs`),
    ],
  };

  const shellProducts = pageResult.items.map((p) => ({
    ...p,
    descripcion: '',
  }));

  return (
    <>
      <CatalogShell
        products={shellProducts}
        initialSearchParams={initialSearchParams}
        initialFacets={facets}
        initialTotalCount={pageResult.totalCount}
        initialHasMore={pageResult.hasMore}
        lockedCategory={cat}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLdStringify(jsonLd),
        }}
      />
    </>
  );
}
