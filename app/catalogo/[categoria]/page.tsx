import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import CatalogShell from '@/app/catalogo/CatalogShell';
import {
  CATEGORY_CONFIGS,
  getCategoryBySlug,
} from '@/lib/catalog-config';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildProductJsonLd,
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

  const rawProducts = await prisma.producto.findMany({
    where: {
      activo: true,
      esBajoPedido: false,
    },
    select: {
      id: true,
      slug: true,
      nombre: true,
      descripcion: true,
      tipo: true,
      aroma: true,
      material: true,
      precio: true,
      esBajoPedido: true,
      stock: true,
      url_imagen: true,
      imagenes: true,
      activo: true,
      temporada: true,
    },
    orderBy: {
      nombre: 'asc',
    },
  });

  const products = rawProducts.map((p) => ({
    ...p,
    url_imagen:
      p.imagenes && p.imagenes.length > 0 ? p.imagenes[0] : p.url_imagen,
    imagenes: undefined,
    dimensiones: null,
    descripcion: p.descripcion ? p.descripcion.slice(0, 160) : '',
  }));

  const categoryProducts = rawProducts.filter((p) => {
    const tipoLower = (p.tipo || '').toLowerCase();
    if (cat.dbTipo === 'VELA_ESCULPIDA') {
      return p.tipo === 'VELA_ESCULPIDA' || p.tipo === 'VELA';
    }
    return tipoLower === cat.dbTipo.toLowerCase();
  });

  const pageUrl = `${SITE_URL}/catalogo/${cat.slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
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
        itemListElement: categoryProducts.slice(0, 20).map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: buildProductJsonLd({
            id: p.id,
            nombre: p.nombre,
            slug: p.slug,
            descripcion: p.descripcion,
            precio: p.precio,
            imagen:
              p.imagenes && p.imagenes.length > 0 ? p.imagenes[0] : p.url_imagen,
            tipo: p.tipo,
            material: p.material,
            stock: p.stock,
            esBajoPedido: p.esBajoPedido,
          }),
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

  return (
    <>
      <CatalogShell
        products={products}
        initialSearchParams={initialSearchParams}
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
