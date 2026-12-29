import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import StoreShell from '@/components/StoreShell';
import { INITIAL_FAQS } from '@/lib/faqs-data';
import {
  buildFaqJsonLd,
  buildProductJsonLd,
  safeJsonLdStringify,
  SITE_URL,
} from '@/lib/seo-schema';

export const dynamic = 'force-dynamic';
export const revalidate = 0; // SSR en tiempo real: consulta directa a Supabase en cada petición para reflejar cambios instantáneamente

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

export default async function Home() {
  // Consulta optimizada a Prisma: únicamente productos activos y campos estrictamente necesarios
  const [rawProducts, resenas, rawColecciones] = await Promise.all([
    prisma.producto.findMany({
      where: { activo: true },
      select: {
        id: true,
        nombre: true,
        slug: true,
        descripcion: true,
        precio: true,
        url_imagen: true,
        tipo: true,
        esBajoPedido: true,
        aroma: true,
        material: true,
        stock: true,
      },
      orderBy: { nombre: 'asc' },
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
          select: {
            producto: {
              select: {
                id: true,
                nombre: true,
                slug: true,
                precio: true,
                url_imagen: true,
                tipo: true,
                esBajoPedido: true,
                aroma: true,
                stock: true,
              },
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

  // Clasificación estricta: aislar productos bajo pedido para evitar duplicidades
  const isBajoPedido = (p: { esBajoPedido?: boolean | null }) => Boolean(p.esBajoPedido);

  const productosBajoPedido = fisherYatesShuffle(rawProducts.filter(isBajoPedido)).slice(0, 6);
  const productosVelasEnvase = fisherYatesShuffle(
    rawProducts.filter((p) => !isBajoPedido(p) && p.tipo === 'VELA_ENVASE')
  ).slice(0, 6);
  const productosJabones = fisherYatesShuffle(
    rawProducts.filter(
      (p) => !isBajoPedido(p) && (p.tipo === 'JABON' || (p.nombre && p.nombre.toLowerCase().includes('jabon')))
    )
  ).slice(0, 6);
  const productosPebeteros = fisherYatesShuffle(
    rawProducts.filter((p) => !isBajoPedido(p) && p.tipo?.toLowerCase() === 'pebetero')
  ).slice(0, 6);
  const productosWaxMelts = fisherYatesShuffle(
    rawProducts.filter((p) => !isBajoPedido(p) && p.tipo?.toLowerCase() === 'waxmell')
  ).slice(0, 6);
  const productosVelasEsculpidas = fisherYatesShuffle(
    rawProducts.filter(
      (p) =>
        !isBajoPedido(p) &&
        p.tipo?.toLowerCase() !== 'pebetero' &&
        p.tipo?.toLowerCase() !== 'waxmell' &&
        (p.tipo === 'VELA_ESCULPIDA' ||
          p.tipo === 'VELA' ||
          (!p.tipo && !p.nombre.toLowerCase().includes('jabon')))
    )
  ).slice(0, 6);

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
  const directInStock = rawProducts.filter(
    (p) => !isBajoPedido(p) && (p.precio ?? 0) > 0 && p.stock > 0
  );
  const masVendidos = [
    ...directInStock.filter((p) => p.tipo === 'VELA_ENVASE').slice(0, 3),
    ...directInStock.filter((p) => p.tipo === 'VELA_ESCULPIDA').slice(0, 2),
    ...directInStock.filter((p) => p.tipo?.toLowerCase() === 'waxmell').slice(0, 1),
    ...directInStock.filter((p) => p.tipo === 'JABON').slice(0, 1),
    ...directInStock.filter((p) => p.tipo?.toLowerCase() === 'pebetero').slice(0, 1),
  ].slice(0, 8);

  const quizProducts = directInStock.map((p) => ({
    id: p.id,
    nombre: p.nombre,
    slug: p.slug,
    precio: p.precio,
    url_imagen: p.url_imagen,
    tipo: p.tipo,
    aroma: p.aroma,
    stock: p.stock,
  }));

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
      {
        '@type': 'ItemList',
        '@id': `${siteUrl}/#catalogo-destacado`,
        name: 'Catálogo Destacado de Sandra Gil Velas Artesanales',
        itemListElement: directInStock.slice(0, 10).map((p, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: buildProductJsonLd({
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
          }),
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
        quizProducts={quizProducts}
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
