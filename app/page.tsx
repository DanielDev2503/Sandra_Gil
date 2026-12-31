import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import StoreShell from '@/components/StoreShell';
import { INITIAL_FAQS } from '@/lib/faqs-data';
import {
  buildFaqJsonLd,
  buildProductJsonLd,
  buildSharedCommercePolicyNodes,
  safeJsonLdStringify,
  SITE_URL,
} from '@/lib/seo-schema';

export const revalidate = 300;

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    SITE_URL
  ),
  title: {
    absolute: 'Sandra Gil Velas | Cera de Soya Artesanales en Bogotá',
  },
  description:
    'Velas aromáticas y decorativas 100% cera de soya vertidas a mano en Bogotá con flores artesanales. Envío Gratis en Bogotá y Sabana y pagos con Wompi.',
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: 'Sandra Gil Velas | Cera de Soya Artesanales en Bogotá',
    description:
      'Velas artesanales con flores hechas a mano y 28 aromas exclusivos. Envío Gratis en Bogotá y la Sabana.',
    url: SITE_URL,
    siteName: 'Sandra Gil Velas Artesanales',
    locale: 'es_CO',
    type: 'website',
  },
};

function fisherYatesShuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const CAROUSEL_PRODUCT_SELECT = {
  id: true,
  nombre: true,
  slug: true,
  precio: true,
  url_imagen: true,
  tipo: true,
  esBajoPedido: true,
  aroma: true,
  stock: true,
} as const;

const CAROUSEL_QUERY_TAKE = 18;

export default async function Home() {
  // Consultas acotadas por categoría: únicamente campos usados por HomeTypeCarousels (sin descripcion ni material)
  const [
    rawBajoPedido,
    rawVelasEnvase,
    rawJabones,
    rawPebeteros,
    rawWaxMelts,
    rawVelasEsculpidas,
    rawCombos,
    jsonLdProducts,
    resenas,
    rawColecciones,
  ] = await Promise.all([
    prisma.producto.findMany({
      where: { activo: true, esBajoPedido: true },
      select: CAROUSEL_PRODUCT_SELECT,
      orderBy: { nombre: 'asc' },
      take: CAROUSEL_QUERY_TAKE,
    }),
    prisma.producto.findMany({
      where: {
        activo: true,
        esBajoPedido: false,
        tipo: 'VELA_ENVASE',
        NOT: { slug: { startsWith: 'combo-' } },
      },
      select: CAROUSEL_PRODUCT_SELECT,
      orderBy: { nombre: 'asc' },
      take: CAROUSEL_QUERY_TAKE,
    }),
    prisma.producto.findMany({
      where: {
        activo: true,
        esBajoPedido: false,
        NOT: { slug: { startsWith: 'combo-' } },
        OR: [
          { tipo: 'JABON' },
          { nombre: { contains: 'jabon', mode: 'insensitive' } },
        ],
      },
      select: CAROUSEL_PRODUCT_SELECT,
      orderBy: { nombre: 'asc' },
      take: CAROUSEL_QUERY_TAKE,
    }),
    prisma.producto.findMany({
      where: { activo: true, esBajoPedido: false, tipo: 'pebetero' },
      select: CAROUSEL_PRODUCT_SELECT,
      orderBy: { nombre: 'asc' },
      take: CAROUSEL_QUERY_TAKE,
    }),
    prisma.producto.findMany({
      where: { activo: true, esBajoPedido: false, tipo: 'waxmell' },
      select: CAROUSEL_PRODUCT_SELECT,
      orderBy: { nombre: 'asc' },
      take: CAROUSEL_QUERY_TAKE,
    }),
    prisma.producto.findMany({
      where: {
        activo: true,
        esBajoPedido: false,
        tipo: { in: ['VELA_ESCULPIDA', 'VELA'] },
      },
      select: CAROUSEL_PRODUCT_SELECT,
      orderBy: { nombre: 'asc' },
      take: CAROUSEL_QUERY_TAKE,
    }),
    prisma.producto.findMany({
      where: {
        activo: true,
        esBajoPedido: false,
        slug: { in: ['combo-ritual-hogar', 'combo-duo-regalo-bogota', 'combo-spa-botanico'] },
      },
      select: CAROUSEL_PRODUCT_SELECT,
      orderBy: { precio: 'desc' },
    }),
    prisma.producto.findMany({
      where: {
        activo: true,
        esBajoPedido: false,
        precio: { gt: 0 },
        stock: { gt: 0 },
      },
      select: {
        id: true,
        nombre: true,
        slug: true,
        descripcion: true,
        precio: true,
        url_imagen: true,
        tipo: true,
        material: true,
        stock: true,
        esBajoPedido: true,
      },
      orderBy: { nombre: 'asc' },
      take: 10,
    }),
    prisma.resena.findMany({
      select: {
        id: true,
        autor: true,
        calificacion: true,
        comentario: true,
        creado_en: true,
        producto: {
          select: {
            nombre: true,
            slug: true,
          },
        },
      },
      orderBy: { creado_en: 'desc' },
      take: 6,
    }),
    prisma.coleccion.findMany({
      where: { activa: true },
      orderBy: [
        { orden: 'asc' },
        { createdAt: 'desc' },
      ],
      select: {
        id: true,
        nombre: true,
        orden: true,
        productos: {
          orderBy: { orden: 'asc' },
          where: {
            producto: { activo: true },
          },
          take: 6,
          select: {
            producto: {
              select: CAROUSEL_PRODUCT_SELECT,
            },
          },
        },
      },
    }),
  ]);

  const coleccionesCuradas = rawColecciones
    .map((c) => ({
      id: c.id,
      nombre: c.nombre,
      productos: c.productos.map((cp) => cp.producto).slice(0, 6),
    }))
    .filter((c) => c.productos.length > 0);

  const productosBajoPedido = fisherYatesShuffle(rawBajoPedido).slice(0, 6);
  const productosVelasEnvase = fisherYatesShuffle(rawVelasEnvase).slice(0, 6);
  const productosJabones = fisherYatesShuffle(rawJabones).slice(0, 6);
  const productosPebeteros = fisherYatesShuffle(rawPebeteros).slice(0, 6);
  const productosWaxMelts = fisherYatesShuffle(rawWaxMelts).slice(0, 6);
  const productosVelasEsculpidas = fisherYatesShuffle(rawVelasEsculpidas).slice(0, 6);

  // Agrupación estricta de productos por tipo para los carruseles del Home (cap a 6 por carrusel)
  const groupedProducts = {
    VELA_ENVASE: productosVelasEnvase,
    VELA_ESCULPIDA: productosVelasEsculpidas,
    JABON: productosJabones,
    pebetero: productosPebeteros,
    waxmell: productosWaxMelts,
    BAJO_PEDIDO: productosBajoPedido,
  };

  // Selección evergreen de "Más Vendidos / Listos para Regalar" (sin depender de temporada)
  const isDirectInStock = (p: { precio: number | null; stock: number }) =>
    (p.precio ?? 0) > 0 && p.stock > 0;
  const masVendidos = [
    ...rawVelasEnvase.filter(isDirectInStock).slice(0, 3),
    ...rawVelasEsculpidas
      .filter((p) => p.tipo === 'VELA_ESCULPIDA' && isDirectInStock(p))
      .slice(0, 2),
    ...rawWaxMelts.filter(isDirectInStock).slice(0, 1),
    ...rawJabones
      .filter((p) => p.tipo === 'JABON' && isDirectInStock(p))
      .slice(0, 1),
    ...rawPebeteros.filter(isDirectInStock).slice(0, 1),
  ].slice(0, 8);

  const hasQuizProducts = jsonLdProducts.length >= 3;

  const categoryOrder = [
    'VELA_ENVASE',
    'VELA_ESCULPIDA',
    'waxmell',
    'pebetero',
    'JABON',
    'BAJO_PEDIDO',
  ] as const;

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    SITE_URL;

  const pageJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      ...buildSharedCommercePolicyNodes(),
      {
        '@type': 'ItemList',
        '@id': `${siteUrl}/#catalogo-destacado`,
        name: 'Catálogo Destacado de Sandra Gil Velas Artesanales',
        itemListElement: jsonLdProducts.map((p, index) => ({
          '@type': 'ListItem',
          position: index + 1,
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
      buildFaqJsonLd(INITIAL_FAQS.slice(0, 8), `${siteUrl}/#faqs`),
    ],
  };

  return (
    <>
      <StoreShell
        groupedProducts={groupedProducts}
        masVendidos={masVendidos}
        combos={rawCombos}
        hasQuizProducts={hasQuizProducts}
        colecciones={coleccionesCuradas}
        categoryOrder={[...categoryOrder]}
        resenas={resenas}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLdStringify(pageJsonLd),
        }}
      />
    </>
  );
}
