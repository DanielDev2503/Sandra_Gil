import type { Metadata } from 'next';
import CatalogShell from './CatalogShell';
import { CATEGORY_CONFIGS } from '@/lib/catalog-config';
import {
  CATALOG_PAGE_SIZE,
  getCatalogFacets,
  parseValidCatalogTypes,
  queryCatalogPage,
} from '@/lib/catalog-query';

export const dynamic = 'force-dynamic';
export const revalidate = 0; // SSR en tiempo real: consulta directa a Supabase en cada petición para reflejar cambios instantáneamente

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const resolvedParams = (await searchParams) || {};
  const rawTipo = typeof resolvedParams.tipo === 'string' ? resolvedParams.tipo.trim() : '';
  const matchedCategory = rawTipo
    ? CATEGORY_CONFIGS.find(
        (c) =>
          c.dbTipo.toLowerCase() === rawTipo.toLowerCase() ||
          c.slug.toLowerCase() === rawTipo.toLowerCase()
      )
    : undefined;

  if (matchedCategory) {
    return {
      title: matchedCategory.metaTitle,
      description: matchedCategory.metaDescription,
      alternates: {
        canonical: `https://sandragilvelas.com/catalogo/${matchedCategory.slug}`,
      },
      openGraph: {
        title: `${matchedCategory.metaTitle} | Sandra Gil Velas`,
        description: matchedCategory.metaDescription,
        url: `https://sandragilvelas.com/catalogo/${matchedCategory.slug}`,
        siteName: 'Sandra Gil Velas Artesanales',
        locale: 'es_CO',
        type: 'website',
      },
    };
  }

  return {
    title: 'Catálogo de Velas de Cera de Soya en Bogotá',
    description:
      'Explora velas aromáticas, esculpidas, wax melts, pebeteros y jabones artesanales hechos a mano en Bogotá. Envío Gratis local y envíos a Colombia.',
    alternates: {
      canonical: 'https://sandragilvelas.com/catalogo',
    },
    openGraph: {
      title: 'Catálogo de Velas de Cera de Soya en Bogotá | Sandra Gil Velas',
      description:
        'Velas artesanales con esencias exclusivas, flores artesanales y cera de soya 100% natural vertidas a mano en Bogotá.',
      url: 'https://sandragilvelas.com/catalogo',
      siteName: 'Sandra Gil Velas Artesanales',
      locale: 'es_CO',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Catálogo de Velas Artesanales | Sandra Gil Velas',
      description:
        'Velas de cera de soya pura y flores artesanales hechas a mano en Bogotá. Compra online segura con envíos nacionales.',
    },
  };
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = (await searchParams) || {};
  const rawTipo = typeof resolvedParams.tipo === 'string' ? resolvedParams.tipo : '';
  const parsedTypes = parseValidCatalogTypes(rawTipo);
  const temporada =
    typeof resolvedParams.temporada === 'string' ? resolvedParams.temporada : '';
  const aroma =
    typeof resolvedParams.aroma === 'string' ? resolvedParams.aroma : '';
  const material =
    typeof resolvedParams.material === 'string' ? resolvedParams.material : '';

  const initialSearchParams = {
    tipo: parsedTypes.join(','),
    temporada,
    aroma,
    material,
  };

  const [pageResult, facets] = await Promise.all([
    queryCatalogPage(
      {
        tipos: parsedTypes,
        temporada: temporada || undefined,
        aromas: aroma ? [aroma] : undefined,
        materials: material ? [material] : undefined,
        page: 1,
        limit: CATALOG_PAGE_SIZE,
      },
      { descriptionMaxLen: 120 }
    ),
    getCatalogFacets(),
  ]);

  const shellProducts = pageResult.items.map((p) => ({
    ...p,
    descripcion: '',
  }));

  return (
    <CatalogShell
      products={shellProducts}
      initialSearchParams={initialSearchParams}
      initialFacets={facets}
      initialTotalCount={pageResult.totalCount}
      initialHasMore={pageResult.hasMore}
    />
  );
}
