import type { Metadata } from 'next';
import CatalogShell from './CatalogShell';
import {
  CATALOG_PAGE_SIZE,
  getCatalogFacets,
  queryCatalogPage,
} from '@/lib/catalog-query';

export const revalidate = 300;

export const metadata: Metadata = {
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

export default async function CatalogPage() {
  const [pageResult, facets] = await Promise.all([
    queryCatalogPage(
      {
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
      initialFacets={facets}
      initialTotalCount={pageResult.totalCount}
      initialHasMore={pageResult.hasMore}
    />
  );
}
