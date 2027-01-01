import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { prisma } from '@/lib/db';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import RecordatoriosSection from '@/components/RecordatoriosSection';
import { EVENTOS } from '@/lib/recordatorios-themes';
import { AROMAS } from '@/lib/aromas';
import {
  buildProductJsonLd,
  safeJsonLdStringify,
  SITE_URL,
  truncateAtWord,
} from '@/lib/seo-schema';

export const revalidate = 300;

const WA_NUMBER = '573175752029';

export const metadata: Metadata = {
  title: 'Recordatorios en Velas para Eventos',
  description:
    'Recordatorios artesanales en cera de soya para bautizos, bodas, baby showers y corporativos en Bogotá. Desde $8.000 COP c/u con Envío Gratis local.',
  alternates: {
    canonical: `${SITE_URL}/recordatorios`,
  },
  openGraph: {
    title: 'Recordatorios en Velas para Eventos | Sandra Gil Velas',
    description:
      'Recordatorios artesanales en cera de soya para bautizos, baby showers, bodas, grados, cumpleaños y eventos corporativos.',
    url: `${SITE_URL}/recordatorios`,
    siteName: 'Sandra Gil Velas Artesanales',
    locale: 'es_CO',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/logo-sandra-1024.png`,
        width: 1024,
        height: 1024,
        alt: 'Recordatorios Artesanales Sandra Gil Velas Bogotá',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Recordatorios en Velas para Eventos | Sandra Gil Velas',
    description:
      'Recordatorios en cera de soya desde $8.000 COP c/u para bautizos, bodas, baby showers, grados y corporativos.',
  },
};

export default async function RecordatoriosPage() {

  const [rawProducts, rawAromas] = await Promise.all([
    prisma.producto.findMany({
      where: {
        activo: true,
        esRecordatorio: true,
      },
      select: {
        id: true,
        slug: true,
        nombre: true,
        descripcion: true,
        precio: true,
        url_imagen: true,
        imagenes: true,
        tipo: true,
        aroma: true,
        esBajoPedido: true,
        esRecordatorio: true,
        tiposRecordatorio: true,
      },
      orderBy: {
        nombre: 'asc',
      },
    }),
    prisma.aroma.findMany({
      where: { activo: true },
      select: { nombre: true },
      orderBy: { nombre: 'asc' },
    }),
  ]);

  const aromas =
    rawAromas.length > 0 ? rawAromas.map((a) => a.nombre) : [...AROMAS];

  const productos = rawProducts.map((p) => {
    const imagen =
      p.imagenes && p.imagenes.length > 0 ? p.imagenes[0] : p.url_imagen;
    return {
      id: p.id,
      slug: p.slug,
      nombre: p.nombre,
      descripcion: p.descripcion,
      descripcionCorta: truncateAtWord(p.descripcion, 140),
      precio: p.precio ?? null,
      imagen: imagen ?? null,
      tipo: p.tipo,
      aroma: p.aroma ?? null,
      esBajoPedido: p.esBajoPedido,
      esRecordatorio: p.esRecordatorio,
      tiposRecordatorio: p.tiposRecordatorio ?? [],
    };
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/recordatorios#page`,
        name: 'Recordatorios Artesanales para Eventos en Bogotá',
        description:
          'Colección de recordatorios artesanales en 100% cera de soya personalizables sobre diseños base para bautizos, baby showers, bodas, grados académicos, cumpleaños, eventos corporativos y homenajes.',
        url: `${SITE_URL}/recordatorios`,
        inLanguage: 'es-CO',
        mainEntity: [
          { '@id': `${SITE_URL}/recordatorios#eventos` },
          { '@id': `${SITE_URL}/recordatorios#productos` },
        ],
      },
      {
        '@type': 'ItemList',
        '@id': `${SITE_URL}/recordatorios#eventos`,
        name: 'Eventos de Recordatorios Sandra Gil',
        itemListElement: EVENTOS.map((evento, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: evento.nombre,
          url: `${SITE_URL}/recordatorios?evento=${evento.slug}`,
        })),
      },
      {
        '@type': 'ItemList',
        '@id': `${SITE_URL}/recordatorios#productos`,
        name: 'Productos Recordatorios y Diseños Base en Cera de Soya',
        itemListElement: productos.slice(0, 20).map((p, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: buildProductJsonLd(
            {
              id: p.id,
              nombre: p.nombre,
              slug: p.slug,
              descripcion: p.descripcion,
              precio: p.precio,
              imagen: p.imagen,
              tipo: p.tipo,
              esBajoPedido: p.esBajoPedido,
            },
            `Recordatorio artesanal ${p.nombre} en 100% cera de soya natural - Sandra Gil Bogotá.`
          ),
        })),
      },
    ],
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#FAF8F5]">
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1">
        {/* Cabecera ultra-compacta sin doble fila de ocasiones */}
        <section className="bg-white border-b border-stone-200/80 py-3.5 sm:py-5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-3xl font-serif text-[#2C2A29] leading-tight">
                Recordatorios para eventos en Bogotá
              </h1>
              <p className="text-xs sm:text-sm text-stone-600 mt-0.5 leading-snug">
                <strong className="text-[#2C2A29]">Desde $8.000 COP c/u</strong> · Personaliza color, aroma y etiqueta para tu celebración.
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0 text-xs sm:text-sm font-semibold">
              <Link
                href="/personalizadas"
                prefetch={false}
                className="inline-flex items-center gap-1 text-[#5C4018] hover:text-[#2E4A3B] transition-colors whitespace-nowrap"
              >
                <span>Ver diseños base</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>

              <a
                href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                  '¡Hola Sandra! Quisiera consultar opciones de recordatorios para un evento.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-stone-700 hover:text-[#2E4A3B] border-b border-stone-300 hover:border-[#2E4A3B] pb-0.5 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#2E4A3B]" aria-hidden="true" />
                <span>Asesoría</span>
              </a>
            </div>
          </div>
        </section>

        {/* Índice compacto en una línea + grilla de 4 columnas + banner de cotización */}
        <RecordatoriosSection
          productos={productos.map((p) => ({
            id: p.id,
            slug: p.slug,
            nombre: p.nombre,
            descripcionCorta: p.descripcionCorta,
            precio: p.precio,
            imagen: p.imagen,
            aroma: p.aroma,
            esBajoPedido: p.esBajoPedido,
            esRecordatorio: p.esRecordatorio,
            tiposRecordatorio: p.tiposRecordatorio,
          }))}
          aromas={aromas}
        />

        {/* Enlaces SEO por ocasión movidos debajo de la grilla (sin duplicar los filtros superiores) */}
        <section
          aria-label="Guías de recordatorios por celebración"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10"
        >
          <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-stone-200/70">
            <span className="text-xs font-semibold text-stone-500 mr-1">Explora por ocasión:</span>
            <Link href="/recordatorios/bautizos" prefetch={false} className="text-xs px-3 py-1.5 rounded-full bg-white border border-stone-200 text-[#2C2A29] hover:border-[#2E4A3B] transition">Bautizos</Link>
            <Link href="/recordatorios/bodas" prefetch={false} className="text-xs px-3 py-1.5 rounded-full bg-white border border-stone-200 text-[#2C2A29] hover:border-[#2E4A3B] transition">Bodas</Link>
            <Link href="/recordatorios/baby-shower-y-primera-comunion" prefetch={false} className="text-xs px-3 py-1.5 rounded-full bg-white border border-stone-200 text-[#2C2A29] hover:border-[#2E4A3B] transition">Baby Shower y Comunión</Link>
            <Link href="/regalos-corporativos" prefetch={false} className="text-xs px-3 py-1.5 rounded-full bg-white border border-stone-200 text-[#2C2A29] hover:border-[#2E4A3B] transition">Regalos Corporativos</Link>
          </div>
        </section>
      </main>

      <Footer />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLdStringify(jsonLd),
        }}
      />
    </div>
  );
}
