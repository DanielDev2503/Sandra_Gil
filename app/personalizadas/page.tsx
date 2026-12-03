import { prisma } from '@/lib/db';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Link from 'next/link';
import {
  MessageCircle,
  Sparkles,
  Layers,
  SlidersHorizontal,
  ArrowRight,
} from 'lucide-react';
import { PersonalizadasProductGrid } from '@/components/PersonalizadasProductCard';
import { buildProductJsonLd, SITE_URL } from '@/lib/seo-schema';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Velas Personalizadas sobre Diseño Base en Bogotá | Sandra Gil',
  description:
    'Elige entre nuestros diseños base de velas artesanales en cera de soya y personaliza color, aroma, etiqueta y cantidad. Cotiza por WhatsApp con envíos en Bogotá y toda Colombia.',
  alternates: {
    canonical: `${SITE_URL}/personalizadas`,
  },
  openGraph: {
    title: 'Velas Personalizadas sobre Diseño Base en Bogotá | Sandra Gil',
    description:
      'Elige entre nuestros diseños base de velas artesanales en cera de soya y personaliza color, aroma, etiqueta y cantidad. Cotiza por WhatsApp con envíos en Bogotá y toda Colombia.',
    url: `${SITE_URL}/personalizadas`,
    siteName: 'Sandra Gil Velas Artesanales',
    locale: 'es_CO',
    type: 'website',
    images: [
      {
        url: `${SITE_URL}/logo-sandra-1024.png`,
        width: 1024,
        height: 1024,
        alt: 'Velas Personalizadas sobre Diseño Base Sandra Gil Bogotá',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Velas Personalizadas sobre Diseño Base | Sandra Gil Velas',
    description:
      'Selecciona cualquiera de nuestras piezas base disponibles bajo pedido y adapta color, aroma, etiqueta y cantidad.',
  },
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const WA_NUMBER = '573175752029';

export default async function PersonalizadasPage() {
  const rawProducts = await prisma.producto.findMany({
    where: { activo: true, esBajoPedido: true },
    select: {
      id: true,
      slug: true,
      nombre: true,
      descripcion: true,
      precio: true,
      aroma: true,
      url_imagen: true,
      imagenes: true,
    },
    orderBy: { nombre: 'asc' },
  });

  const products = rawProducts.map((p) => ({
    id: p.id,
    slug: p.slug,
    nombre: p.nombre,
    descripcion: p.descripcion,
    precio: p.precio ?? null,
    aroma: p.aroma,
    url_imagen:
      p.imagenes && p.imagenes.length > 0 ? p.imagenes[0] : p.url_imagen,
  }));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/personalizadas#page`,
        name: 'Velas Personalizadas Artesanales sobre Diseño Base',
        description:
          'Catálogo de piezas base bajo pedido en 100% cera de soya natural disponibles para personalizar en color, aroma, etiqueta y cantidad.',
        url: `${SITE_URL}/personalizadas`,
        inLanguage: 'es-CO',
        mainEntity: { '@id': `${SITE_URL}/personalizadas#productos` },
      },
      {
        '@type': 'ItemList',
        '@id': `${SITE_URL}/personalizadas#productos`,
        name: 'Diseños Base Disponibles Bajo Pedido',
        itemListElement: products.slice(0, 20).map((p, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: buildProductJsonLd(
            {
              nombre: p.nombre,
              slug: p.slug,
              descripcion: p.descripcion,
              precio: p.precio,
              imagen: p.url_imagen,
            },
            `Diseño base bajo pedido ${p.nombre} elaborado en 100% cera de soya natural - Sandra Gil Bogotá.`
          ),
        })),
      },
    ],
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#FAF8F5]">
      <Header />

      <main className="flex-1">
        {/* ── NUEVA CABECERA DE PERSONALIZACIÓN SOBRE CATÁLOGO BASE ── */}
        <section className="bg-[#FAF8F5] border-b border-stone-200/70 py-5 sm:py-8">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
              {/* COLUMNA IZQUIERDA: Badge, único H1 y Subtítulo aclaratorio */}
              <div className="lg:col-span-6 text-center lg:text-left space-y-3">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#855E16] font-semibold bg-white border border-[#B88A32]/40 rounded-full px-3.5 py-1 shadow-2xs">
                  <Sparkles className="w-3.5 h-3.5 text-[#855E16] shrink-0" />
                  Piezas Bajo Pedido · Personalización sobre Catálogo Base
                </span>

                <h1 className="text-xl sm:text-3xl lg:text-[2.15rem] font-serif text-[#4A3210] leading-tight">
                  Velas Personalizadas Artesanales: Elige un Diseño Base y Adáptalo a tu Medida
                </h1>

                <p className="text-xs sm:text-sm lg:text-base text-[#5C4018] font-light leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  No elaboramos diseños desde cero ni fabricamos moldes nuevos. Selecciona cualquiera de nuestras piezas base disponibles bajo pedido y solicita modificaciones en color, aroma, etiqueta y cantidad para recibir tu cotización en Bogotá y toda Colombia.
                </p>
              </div>

              {/* COLUMNA DERECHA: Guía visual rápida en 3 pasos (Desktop/Tablet) */}
              <div className="hidden sm:block lg:col-span-6">
                <ol className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-1 gap-3.5 bg-white/90 border border-[#B88A32]/30 rounded-2xl p-4 sm:p-5 shadow-2xs">
                  <li className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-full bg-[#F4EFE6] border border-[#B88A32]/40 flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4 text-[#855E16]" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-serif text-sm sm:text-base font-medium text-[#4A3210]">
                        1. Escoge tu diseño base
                      </h2>
                      <p className="text-xs text-[#5C4018] font-light leading-relaxed">
                        Explora las creaciones de esta colección.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3 md:border-l lg:border-l-0 lg:border-t border-stone-200/70 md:pl-3 lg:pl-0 lg:pt-3">
                    <span className="w-8 h-8 rounded-full bg-[#F4EFE6] border border-[#B88A32]/40 flex items-center justify-center shrink-0">
                      <SlidersHorizontal className="w-4 h-4 text-[#855E16]" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-serif text-sm sm:text-base font-medium text-[#4A3210]">
                        2. Define tus modificaciones
                      </h2>
                      <p className="text-xs text-[#5C4018] font-light leading-relaxed">
                        Ajusta colores, fragancias y presentación.
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-3 md:border-l lg:border-l-0 lg:border-t border-stone-200/70 md:pl-3 lg:pl-0 lg:pt-3">
                    <span className="w-8 h-8 rounded-full bg-[#F4EFE6] border border-[#B88A32]/40 flex items-center justify-center shrink-0">
                      <MessageCircle className="w-4 h-4 text-[#855E16]" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-serif text-sm sm:text-base font-medium text-[#4A3210]">
                        3. Cotiza por WhatsApp
                      </h2>
                      <p className="text-xs text-[#5C4018] font-light leading-relaxed">
                        Recibe tiempos de entrega y presupuesto según cantidad.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>

              {/* Pasos compactos en móvil */}
              <ol className="sm:hidden grid grid-cols-3 gap-2 text-center border-t border-stone-200/70 pt-3">
                <li className="flex flex-col items-center px-1">
                  <span className="font-serif text-[#855E16] text-base font-medium leading-none">
                    01
                  </span>
                  <span className="text-[11px] text-[#4A3210] font-medium leading-tight mt-1">
                    Escoge tu diseño base
                  </span>
                </li>
                <li className="flex flex-col items-center px-1">
                  <span className="font-serif text-[#855E16] text-base font-medium leading-none">
                    02
                  </span>
                  <span className="text-[11px] text-[#4A3210] font-medium leading-tight mt-1">
                    Define modificaciones
                  </span>
                </li>
                <li className="flex flex-col items-center px-1">
                  <span className="font-serif text-[#855E16] text-base font-medium leading-none">
                    03
                  </span>
                  <span className="text-[11px] text-[#4A3210] font-medium leading-tight mt-1">
                    Cotiza por WhatsApp
                  </span>
                </li>
              </ol>
            </div>
          </div>
        </section>

        {/* ── BANNER ENLACE A RECORDATORIOS ── */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5">
          <Link
            href="/recordatorios"
            prefetch={false}
            className="flex flex-col sm:flex-row items-center justify-between gap-2 rounded-2xl bg-[#F4EFE6] border border-[#B88A32]/35 px-4 sm:px-6 py-3 text-center sm:text-left hover:border-[#B88A32] transition-colors group"
          >
            <span className="text-xs sm:text-sm text-[#4A3210]">
              ¿Buscas recordatorios para tu evento? Explora las opciones por celebración en nuestra galería temática.
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-bold text-[#855E16] shrink-0 group-hover:translate-x-0.5 transition-transform">
              <span>Ver Recordatorios</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>

        {/* ── CONTENEDOR PRINCIPAL DE PRODUCTOS ── */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-12 overflow-x-hidden">
          {products.length === 0 ? (
            <div className="text-center py-16 sm:py-24 space-y-5 sm:space-y-6">
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-[#F4EFE6] border border-[#B88A32]/30 rounded-full flex items-center justify-center mx-auto">
                <Sparkles className="w-8 h-8 sm:w-10 sm:h-10 text-[#855E16]" />
              </div>
              <h2 className="text-xl sm:text-2xl font-serif text-[#4A3210]">
                Próximamente
              </h2>
              <p className="text-[#5C4018] text-xs sm:text-sm max-w-md mx-auto">
                Estamos preparando nuestra colección de diseños base bajo pedido. Mientras tanto, escríbenos por WhatsApp para conocer las piezas disponibles y recibir tu cotización.
              </p>
              <a
                href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                  'Hola Sandra, quisiera conocer los diseños base disponibles bajo pedido para cotizar.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 min-h-[44px] bg-[#855E16] hover:bg-[#5C4018] text-white text-xs uppercase tracking-widest font-bold rounded-full transition-all duration-300 shadow-md hover:shadow-lg"
              >
                <MessageCircle className="w-4 h-4 shrink-0 text-white" />
                Cotizar por WhatsApp
              </a>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 pb-3 mb-4 border-b border-stone-200/60">
                <div className="flex items-baseline gap-3">
                  <h2 className="text-lg sm:text-xl font-serif text-[#4A3210]">
                    Diseños Base Disponibles
                  </h2>
                  <span className="hidden md:inline text-xs text-[#5C4018] font-light">
                    — Selecciona una pieza base y solicita tus modificaciones por WhatsApp.
                  </span>
                </div>
                <span className="text-[11px] uppercase tracking-wider text-[#855E16] font-medium">
                  {products.length} modelos base
                </span>
              </div>

              <PersonalizadasProductGrid products={products} />
            </>
          )}

          {/* CTA Final alineado con el modelo de diseño base */}
          <div className="mt-12 sm:mt-16 bg-gradient-to-r from-[#4A3210] to-[#855E16] rounded-2xl p-6 sm:p-8 text-center text-white space-y-4 shadow-lg">
            <h2 className="text-xl sm:text-2xl font-serif">
              ¿Buscas un detalle para tu evento?
            </h2>
            <p className="text-xs sm:text-sm text-white/95 max-w-lg mx-auto font-light">
              Elige cualquier diseño base y cuéntanos qué color, aroma, etiqueta y cantidad necesitas.
            </p>
            <a
              href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                'Hola Sandra, elegí un diseño base del catálogo y quisiera cotizar personalización en color, aroma, etiqueta y cantidad.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 min-h-[44px] bg-white text-[#4A3210] text-xs uppercase tracking-widest font-bold rounded-full transition-all duration-300 hover:bg-[#FAF8F5] shadow-md"
            >
              <MessageCircle className="w-4 h-4 shrink-0 text-[#855E16]" />
              Cotizar por WhatsApp
            </a>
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
