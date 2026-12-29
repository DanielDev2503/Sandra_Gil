import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import ProductDetailShell from './ProductDetailShell';
import { notFound, permanentRedirect } from 'next/navigation';
import { DEFAULT_BOTANICAL_AROMAS } from '@/lib/aromas';
import {
  formatProductTitle,
  getCategoryByDbTipo,
  stripHtml,
} from '@/lib/catalog-config';
import {
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
  safeJsonLdStringify,
  SITE_URL,
  truncateAtWord,
} from '@/lib/seo-schema';
import { sanitizeProductDescriptionHtml } from '@/lib/sanitize-html';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 300;
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}


export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;

  let product = await prisma.producto.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      nombre: true,
      descripcion: true,
      tipo: true,
      activo: true,
      url_imagen: true,
      imagenes: true,
    },
  });

  // Fallback metadata lookup if requested by legacy id
  if (!product) {
    product = await prisma.producto.findUnique({
      where: { id: slug },
      select: {
        id: true,
        slug: true,
        nombre: true,
        descripcion: true,
        tipo: true,
        activo: true,
        url_imagen: true,
        imagenes: true,
      },
    });
  }

  if (!product || !product.activo) {
    return {
      title: 'Producto no encontrado',
      description: 'El producto solicitado no está disponible actualmente.',
    };
  }

  const cleanName = formatProductTitle(product.nombre);
  const category = getCategoryByDbTipo(product.tipo);
  const isJabon = product.tipo === 'JABON';
  const tipoNorm = product.tipo?.toLowerCase();
  const isPebetero = tipoNorm === 'pebetero';
  const isWaxMelt = tipoNorm === 'waxmell';
  const title = isJabon || tipoNorm === 'jabon'
    ? `${cleanName} · Jabón Artesanal`
    : isPebetero
      ? `${cleanName} · Pebetero Artesanal`
      : isWaxMelt
        ? `${cleanName} · Wax Melt de Soya`
        : `${cleanName} · Vela de Cera de Soya`;
  const rawDesc =
    stripHtml(sanitizeProductDescriptionHtml(product.descripcion)) ||
    (isJabon || tipoNorm === 'jabon'
      ? 'Jabón artesanal botánico formulado con extractos naturales y aceites nutritivos en Bogotá. Envío Gratis local.'
      : isPebetero
        ? 'Pebetero artesanal diseñado para difundir aromas naturales de forma elegante y segura en Bogotá. Envío Gratis local.'
        : isWaxMelt
          ? 'Wax melt artesanal de cera de soya natural para aromatizar espacios sin pabilo en Bogotá. Envío Gratis local.'
          : 'Vela artesanal vertida a mano con cera de soya natural y esencias exclusivas en Bogotá. Envío Gratis local.');
  const description = truncateAtWord(rawDesc, 155);
  const imageUrl =
    product.imagenes && product.imagenes.length > 0
      ? product.imagenes[0]
      : product.url_imagen || '/logo-sandra.png';
  const canonicalUrl = `${SITE_URL}/productos/${product.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${cleanName} | Sandra Gil Velas`,
      description,
      url: canonicalUrl,
      siteName: 'Sandra Gil Velas Artesanales',
      locale: 'es_CO',
      type: 'website',
      images: [
        {
          url: imageUrl,
          alt: `${cleanName} · ${category.singularLabel} Sandra Gil Bogotá`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Sandra Gil Velas`,
      description,
      images: [imageUrl],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;

  // Query database for product with reviews and active variations by slug with explicit select
  const product = await prisma.producto.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      nombre: true,
      descripcion: true,
      tipo: true,
      aroma: true,
      material: true,
      dimensiones: true,
      precio: true,
      esBajoPedido: true,
      stock: true,
      url_imagen: true,
      imagenes: true,
      activo: true,
      resenas: {
        select: {
          id: true,
          producto_id: true,
          autor: true,
          calificacion: true,
          comentario: true,
          creado_en: true,
        },
        orderBy: { creado_en: 'desc' },
      },
      variaciones: {
        where: { activo: true },
        select: {
          id: true,
          nombre: true,
          imagen: true,
          precio: true,
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  // Fallback para URLs indexadas previamente con UUID (Redirección 301 SEO)
  if (!product) {
    const productoPorId = await prisma.producto.findUnique({
      where: { id: slug },
      select: { slug: true },
    });
    if (productoPorId?.slug) {
      permanentRedirect(`/productos/${productoPorId.slug}`);
    }
    notFound();
  }

  if (!product.activo) {
    notFound();
  }

  const resenas = product.resenas || [];
  const variaciones = product.variaciones || [];

  // Fetch all active aromas from DB (Fuente única de verdad)
  let availableAromas: string[] = [];
  try {
    const aromasDb = await prisma.aroma.findMany({
      where: { activo: true },
      select: { nombre: true },
      orderBy: { nombre: 'asc' },
    });
    availableAromas = aromasDb.map((a: { nombre: string }) => a.nombre);
  } catch (err) {
    console.error('Error fetching from Aroma model:', err);
  }

  if (availableAromas.length === 0) {
    availableAromas = [...DEFAULT_BOTANICAL_AROMAS];
  }

  // Fetch up to 4 other active products for the "Productos que te pueden interesar" section with explicit select
  let relatedProducts: Array<{
    id: string;
    slug: string;
    nombre: string;
    descripcion: string;
    tipo?: string | null;
    precio: number | null;
    esBajoPedido: boolean;
    stock: number;
    url_imagen: string | null;
    imagenes: string[];
    activo: boolean;
    aroma: string | null;
    material: string | null;
    dimensiones: string | null;
  }> = [];
  try {
    relatedProducts = await prisma.producto.findMany({
      where: {
        activo: true,
        id: { not: product.id },
      },
      select: {
        id: true,
        slug: true,
        nombre: true,
        descripcion: true,
        tipo: true,
        precio: true,
        esBajoPedido: true,
        stock: true,
        url_imagen: true,
        imagenes: true,
        activo: true,
        aroma: true,
        material: true,
        dimensiones: true,
      },
      take: 4,
    });
  } catch (relatedError) {
    console.error('Error fetching related products:', relatedError);
  }

  // Schema.org Structured Data (centralizado con shippingDetails Bogotá/Nacional y returnPolicy Ley 1480)
  const cleanName = formatProductTitle(product.nombre);
  const category = getCategoryByDbTipo(product.tipo);
  const productCanonicalUrl = `${SITE_URL}/productos/${product.slug}`;

  const sanitizedDescription = sanitizeProductDescriptionHtml(product.descripcion);

  const productJsonLd = {
    '@context': 'https://schema.org',
    ...buildProductJsonLd({
      id: product.id,
      nombre: product.nombre,
      slug: product.slug,
      descripcion: sanitizedDescription,
      precio: product.precio,
      imagen: product.url_imagen,
      imagenes: product.imagenes,
      tipo: product.tipo,
      material: product.material,
      stock: product.stock,
      esBajoPedido: product.esBajoPedido,
      resenas,
    }),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    ...buildBreadcrumbJsonLd([
      { name: 'Inicio', url: SITE_URL },
      { name: 'Catálogo', url: `${SITE_URL}/catalogo` },
      { name: category.label, url: `${SITE_URL}/catalogo/${category.slug}` },
      { name: cleanName, url: productCanonicalUrl },
    ]),
  };

  const productProps = {
    id: product.id,
    slug: product.slug,
    nombre: product.nombre,
    descripcion: sanitizedDescription,
    tipo: product.tipo,
    aroma: product.aroma,
    material: product.material,
    dimensiones: product.dimensiones,
    precio: product.precio,
    esBajoPedido: product.esBajoPedido,
    stock: product.stock,
    url_imagen: product.url_imagen,
    imagenes: product.imagenes,
    activo: product.activo,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(breadcrumbJsonLd) }}
      />
      <ProductDetailShell
        product={productProps}
        resenas={resenas}
        availableAromas={availableAromas}
        relatedProducts={relatedProducts}
        variaciones={variaciones}
      />
    </>
  );
}
