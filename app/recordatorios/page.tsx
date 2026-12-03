import type { Metadata } from 'next';
import Link from 'next/link';
import { MessageCircle, Sparkles, ArrowRight } from 'lucide-react';
import { prisma } from '@/lib/db';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import RecordatoriosSection from '@/components/RecordatoriosSection';
import { EVENTOS, isEventoSlug } from '@/lib/recordatorios-themes';
import { buildProductJsonLd, SITE_URL, truncateAtWord } from '@/lib/seo-schema';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const WA_NUMBER = '573175752029';

export const metadata: Metadata = {
  title:
    'Recordatorios para Eventos en Bogotá: Bautizos, Bodas, Grados y Más | Sandra Gil',
  description:
    'Recordatorios artesanales en cera de soya para bautizos, baby showers, bodas, grados, cumpleaños, eventos corporativos y homenajes. Elige un diseño base y personalízalo. Envíos en Bogotá y Colombia.',
  alternates: {
    canonical: `${SITE_URL}/recordatorios`,
  },
  openGraph: {
    title:
      'Recordatorios para Eventos en Bogotá: Bautizos, Bodas, Grados y Más | Sandra Gil',
    description:
      'Recordatorios artesanales en cera de soya para bautizos, baby showers, bodas, grados, cumpleaños, eventos corporativos y homenajes. Elige un diseño base y personalízalo.',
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
    title:
      'Recordatorios para Eventos en Bogotá | Sandra Gil Velas Artesanales',
    description:
      'Recordatorios en cera de soya para bautizos, bodas, baby showers, grados, cumpleaños, corporativos y homenajes.',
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

  const rawProducts = await prisma.producto.findMany({
    where: { activo: true, esRecordatorio: true },
    select: {
      id: true,
      slug: true,
      nombre: true,
      descripcion: true,
      precio: true,
      url_imagen: true,
      imagenes: true,
      tiposRecordatorio: true,
    },
    orderBy: { nombre: 'asc' },
  });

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
        name: 'Productos Recordatorios en Cera de Soya',
        itemListElement: productos.map((p, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: buildProductJsonLd(
            {
              nombre: p.nombre,
              slug: p.slug,
              descripcion: p.descripcion,
              precio: p.precio,
              imagen: p.imagen,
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
        {/* Cabecera compacta de página */}
        <section className="bg-[#FAF8F5] border-b border-stone-200/70 py-6 sm:py-10">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#855E16] font-semibold bg-white border border-[#B88A32]/40 rounded-full px-3.5 py-1 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#855E16] shrink-0" />
              Recordatorios Artesanales · Cera de Soya
            </span>

            <h1 className="text-2xl sm:text-4xl lg:text-[2.6rem] font-serif text-[#4A3210] leading-tight">
              Recordatorios Artesanales para Eventos en Bogotá
            </h1>

            <p className="text-sm sm:text-base text-[#5C4018] font-light leading-relaxed max-w-2xl mx-auto">
              Trabajamos sobre nuestros diseños base de catálogo: no creamos moldes ni piezas desde cero, sino que adaptamos color, aroma, etiqueta y cantidad para tu celebración.
            </p>

            <div className="pt-1">
              <Link
                href="/personalizadas"
                prefetch={false}
                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold text-[#855E16] hover:text-[#4A3210] transition-colors"
              >
                <span>Ver todas las piezas base personalizables</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Sección Interactiva con 7 Botones + Pantalla Completa Tematizada */}
        <RecordatoriosSection
          productos={productos.map((p) => ({
            id: p.id,
            slug: p.slug,
            nombre: p.nombre,
            descripcionCorta: p.descripcionCorta,
            precio: p.precio,
            imagen: p.imagen,
            tiposRecordatorio: p.tiposRecordatorio,
          }))}
          initialEvento={initialEvento}
        />

        {/* Bloque SEO Server-Rendered: Indexable por Googlebot / AI Search */}
        <section
          aria-labelledby="seo-guia-recordatorios"
          className="bg-[#F4EFE6]/70 border-t border-stone-200/70 py-10 sm:py-14"
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="max-w-2xl space-y-1.5">
              <h2
                id="seo-guia-recordatorios"
                className="text-xl sm:text-2xl font-serif text-[#4A3210]"
              >
                Guía de recordatorios por evento
              </h2>
              <p className="text-xs sm:text-sm text-[#5C4018] font-light">
                Explora cada ocasión especial y accede directamente a los diseños base disponibles en Bogotá con envíos a toda Colombia.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {EVENTOS.map((evento) => {
                const eventProducts = productos.filter((p) =>
                  p.tiposRecordatorio.includes(evento.slug)
                );

                return (
                  <article
                    key={evento.slug}
                    className="rounded-2xl bg-white border border-stone-200/80 p-5 flex flex-col justify-between gap-3 shadow-2xs"
                  >
                    <div className="space-y-2">
                      <h3 className="font-serif text-base sm:text-lg font-medium text-[#4A3210]">
                        <Link
                          href={`/recordatorios?evento=${evento.slug}`}
                          prefetch={false}
                          className="hover:text-[#855E16] transition-colors"
                        >
                          {evento.nombre}
                        </Link>
                      </h3>
                      <p className="text-xs text-[#5C4018] font-light leading-relaxed">
                        {evento.seoCopy}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-stone-200/60">
                      {eventProducts.length > 0 ? (
                        <ul className="flex flex-wrap gap-1.5">
                          {eventProducts.map((prod) => (
                            <li key={prod.id}>
                              <Link
                                href={`/productos/${prod.slug}`}
                                prefetch={false}
                                className="inline-block text-[11px] font-medium text-[#855E16] bg-[#FAF8F5] hover:bg-[#F4EFE6] border border-[#B88A32]/40 rounded-full px-2.5 py-1 transition-colors"
                              >
                                {prod.nombre}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <a
                          href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                            `¡Hola Sandra! Quisiera consultar diseños base de recordatorios para ${evento.nombre}.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#855E16] hover:text-[#4A3210] transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Consulta diseños base por WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
    </div>
  );
}
