import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { prisma } from '@/lib/db';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import RecordatoriosSection from '@/components/RecordatoriosSection';
import { EVENTOS, isEventoSlug } from '@/lib/recordatorios-themes';
import { AROMAS } from '@/lib/aromas';
import {
  buildProductJsonLd,
  safeJsonLdStringify,
  SITE_URL,
  truncateAtWord,
} from '@/lib/seo-schema';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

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

export default async function RecordatoriosPage({
  searchParams,
}: {
  searchParams: Promise<{ evento?: string | string[] }>;
}) {
  const resolvedParams = await searchParams;
  const rawEvento = Array.isArray(resolvedParams?.evento)
    ? resolvedParams.evento[0]
    : resolvedParams?.evento;
  const initialEvento = isEventoSlug(rawEvento) ? rawEvento : null;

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

      <main className="flex-1">
        {/* Cabecera editorial compacta */}
        <section className="bg-[#FAF8F5] border-b border-stone-200/70 py-4 sm:py-6">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-8 items-end">
              <div className="lg:col-span-8 space-y-1.5">
                <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-[#855E16]">
                  Recordatorios Artesanales · 100% Cera de Soya
                </p>

                <h1 className="text-2xl sm:text-3xl font-serif text-[#4A3210] leading-tight">
                  Recordatorios Artesanales para Eventos en Bogotá
                </h1>

                <p className="text-xs sm:text-sm text-[#5C4018] font-light leading-relaxed max-w-2xl">
                  <strong>Desde $8.000 COP c/u según diseño, empaque y cantidad.</strong> Elige uno de nuestros diseños base artesanales en 100% cera de soya y personaliza color, aroma y etiqueta para tu celebración.
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1.5">
                  <Link href="/recordatorios/bautizos" prefetch={false} className="text-[11px] px-3 py-1 rounded-full bg-white border border-[#B88A32]/35 text-[#4A3210] hover:bg-[#F4EFE6] transition">Bautizos</Link>
                  <Link href="/recordatorios/bodas" prefetch={false} className="text-[11px] px-3 py-1 rounded-full bg-white border border-[#B88A32]/35 text-[#4A3210] hover:bg-[#F4EFE6] transition">Bodas</Link>
                  <Link href="/recordatorios/baby-shower-y-primera-comunion" prefetch={false} className="text-[11px] px-3 py-1 rounded-full bg-white border border-[#B88A32]/35 text-[#4A3210] hover:bg-[#F4EFE6] transition">Baby Shower y Comunión</Link>
                  <Link href="/regalos-corporativos" prefetch={false} className="text-[11px] px-3 py-1 rounded-full bg-white border border-[#B88A32]/35 text-[#4A3210] hover:bg-[#F4EFE6] transition">Regalos Corporativos</Link>
                </div>
              </div>

              <div className="lg:col-span-4 flex flex-wrap lg:justify-end items-center gap-4 pt-1 lg:pt-0">
                <Link
                  href="/personalizadas"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold text-[#855E16] hover:text-[#4A3210] transition-colors"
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
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A3210] hover:text-[#855E16] border-b border-stone-300 hover:border-[#855E16] pb-0.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#855E16]" aria-hidden="true" />
                  <span>Asesoría WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Índice compacto en una línea + grilla de productos + banner de cotización */}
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
          initialEvento={initialEvento}
        />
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
