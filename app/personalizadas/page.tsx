import { prisma } from '@/lib/db';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Link from 'next/link';
import { MessageCircle, ArrowRight, ChevronDown } from 'lucide-react';
import PersonalizadasCatalogClient from '@/components/PersonalizadasCatalogClient';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildProductJsonLd,
  safeJsonLdStringify,
  SITE_URL,
} from '@/lib/seo-schema';
import { WHATSAPP_NUMBER } from '@/lib/store-policies';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Velas Personalizadas sobre Diseño Base',
  description:
    'Elige diseños base en cera de soya y adapta color, aroma y etiqueta. Desde $8.000 COP c/u en Bogotá con paquetes x6, x12, x24 y 50+ unidades.',
  alternates: {
    canonical: `${SITE_URL}/personalizadas`,
  },
  openGraph: {
    title: 'Velas Personalizadas sobre Diseño Base | Sandra Gil Velas',
    description:
      'Adapta color, aroma, etiqueta y empaque sobre nuestros diseños base artesanales en Bogotá.',
    url: `${SITE_URL}/personalizadas`,
    siteName: 'Sandra Gil Velas Artesanales',
    locale: 'es_CO',
    type: 'website',
  },
};

const PERSONALIZADAS_FAQS = [
  {
    pregunta: '¿Elaboran moldes nuevos o diseños desde cero?',
    respuesta:
      'Trabajamos sobre nuestra colección de diseños base artesanales para asegurar acabados limpios y entregas puntuales. Sobre cualquier modelo puedes elegir color, aroma, etiqueta y cantidad.',
  },
  {
    pregunta: '¿Desde qué precio y cantidad se pueden cotizar?',
    respuesta:
      'Manejamos paquetes orientativos x6, x12, x24 y 50+ unidades. El precio depende del modelo base, personalización de etiqueta y empaque.',
  },
  {
    pregunta: '¿Con cuánta anticipación debo hacer mi pedido personalizado?',
    respuesta:
      'Sugerimos coordinar con 2 a 3 semanas de anticipación para lotes de eventos y bodas. Para cantidades menores en Bogotá, consúltanos disponibilidad por WhatsApp.',
  },
];

const VOLUME_PACKS = [
  { qty: 'x6 unidades', label: 'Reuniones íntimas', desc: 'Detalles familiares o cenas especiales.' },
  { qty: 'x12 unidades', label: 'Celebraciones pequeñas', desc: 'Baby showers, cumpleaños y despedidas.' },
  { qty: 'x24 unidades', label: 'Eventos medianos', desc: 'Bautizos, primeras comuniones y grados.' },
  { qty: '50+ unidades', label: 'Bodas y empresas', desc: 'Producción programada con etiqueta o logotipo.' },
];

export const revalidate = 300;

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
      tiposRecordatorio: true,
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
    url_imagen: p.imagenes && p.imagenes.length > 0 ? p.imagenes[0] : p.url_imagen,
    tiposRecordatorio: p.tiposRecordatorio,
  }));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/personalizadas#page`,
        name: 'Velas Personalizadas Artesanales sobre Diseño Base',
        description:
          'Catálogo de piezas base bajo pedido en cera de soya disponibles para personalizar en color, aroma, etiqueta y cantidad.',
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
          item: buildProductJsonLd({
            id: p.id,
            nombre: p.nombre,
            slug: p.slug,
            descripcion: p.descripcion,
            precio: p.precio,
            imagen: p.url_imagen,
            esBajoPedido: true,
          }),
        })),
      },
      buildBreadcrumbJsonLd([
        { name: 'Inicio', url: SITE_URL },
        { name: 'Velas Personalizadas', url: `${SITE_URL}/personalizadas` },
      ]),
      buildFaqJsonLd(PERSONALIZADAS_FAQS, `${SITE_URL}/personalizadas#faqs`),
    ],
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#FAF8F5]">
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1">
        {/* Cabecera ultra-compacta: los diseños aparecen en la 1ra pantalla (móvil y escritorio) */}
        <section className="bg-white border-b border-stone-200/80 py-3.5 sm:py-5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="min-w-0">
              <h1 className="text-xl sm:text-3xl font-serif text-[#2C2A29] leading-tight">
                Velas personalizadas sobre diseño base
              </h1>
              <p className="text-xs sm:text-sm text-stone-600 mt-0.5 leading-snug">
                <strong className="text-[#2C2A29]">Desde $8.000 COP c/u</strong> · Personaliza color, aroma y etiqueta en {products.length} modelos.
              </p>
            </div>
            <div className="flex items-center gap-4 shrink-0 text-xs sm:text-sm font-semibold">
              <a
                href="#como-funciona"
                className="text-stone-600 hover:text-[#2E4A3B] underline underline-offset-4 transition-colors"
              >
                ¿Cómo funciona?
              </a>
              <Link
                href="/recordatorios"
                prefetch={false}
                className="inline-flex items-center gap-1 text-[#5C4018] hover:text-[#2E4A3B] transition-colors whitespace-nowrap"
              >
                <span>Ver recordatorios</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Catálogo filtrable inmediatamente visible */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-10">
          <PersonalizadasCatalogClient products={products} />

          {/* Guía de 3 pasos movida debajo del catálogo para priorizar conversión visual */}
          <section
            id="como-funciona"
            aria-labelledby="como-funciona-heading"
            className="bg-white rounded-xl border border-stone-200/80 p-5 sm:p-8 space-y-6"
          >
            <h2 id="como-funciona-heading" className="text-2xl font-serif text-[#2C2A29]">
              ¿Cómo funciona la personalización?
            </h2>
            <ol className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <li className="flex items-start gap-3">
                <span className="font-serif text-xl font-semibold text-[#855E16] shrink-0">1.</span>
                <div>
                  <h3 className="font-serif text-base text-[#2C2A29]">Escoge tu diseño base</h3>
                  <p className="text-sm text-stone-600">Filtra por ocasión o busca tu modelo favorito.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-serif text-xl font-semibold text-[#855E16] shrink-0">2.</span>
                <div>
                  <h3 className="font-serif text-base text-[#2C2A29]">Define tus detalles</h3>
                  <p className="text-sm text-stone-600">Aroma, color y rango de unidades.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-serif text-xl font-semibold text-[#855E16] shrink-0">3.</span>
                <div>
                  <h3 className="font-serif text-base text-[#2C2A29]">Cotiza por WhatsApp</h3>
                  <p className="text-sm text-stone-600">Te confirmamos presupuesto y fecha de entrega.</p>
                </div>
              </li>
            </ol>

            {/* Tabla/Guía única de volumen (reemplaza 148 chips repetidos) */}
            <div className="pt-5 border-t border-stone-200/80 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <h3 className="text-xl font-serif text-[#2C2A29]">
                  Cantidades disponibles para tu evento
                </h3>
                <span className="text-xs sm:text-sm font-medium text-[#5C4018]">
                  Etiqueta personalizada disponible en todos los paquetes · Envíos a toda Colombia
                </span>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {VOLUME_PACKS.map((pack) => (
                  <div key={pack.qty} className="rounded-xl bg-[#FAF8F5] border border-stone-200/70 p-4 space-y-1">
                    <p className="font-serif text-lg text-[#2C2A29]">{pack.qty}</p>
                    <p className="text-xs font-semibold text-[#855E16]">{pack.label}</p>
                    <p className="text-sm text-stone-600">{pack.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* FAQs */}
          <section className="space-y-3 max-w-3xl mx-auto">
            <h2 className="text-2xl font-serif text-[#2C2A29] text-center mb-4">
              Preguntas frecuentes sobre personalización
            </h2>
            {PERSONALIZADAS_FAQS.map((faq) => (
              <details
                key={faq.pregunta}
                className="group bg-white rounded-xl border border-stone-200/80 p-4 open:border-[#B88A32]/60"
              >
                <summary className="font-serif text-base text-[#2C2A29] cursor-pointer list-none flex items-center justify-between gap-3">
                  <span>{faq.pregunta}</span>
                  <ChevronDown className="w-4 h-4 text-[#855E16] shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="text-sm text-stone-600 leading-relaxed mt-2 pt-2 border-t border-stone-100">
                  {faq.respuesta}
                </p>
              </details>
            ))}
          </section>

          <div className="bg-[#23201E] rounded-xl p-8 text-center text-white space-y-4">
            <h2 className="text-2xl font-serif">¿Necesitas asesoría para tu evento?</h2>
            <p className="text-base text-stone-300 max-w-lg mx-auto">
              Cuéntanos tu fecha, cantidad estimada y paleta de colores y te ayudamos a elegir.
            </p>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                'Hola Sandra, quiero cotizar velas personalizadas para un evento.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[46px] btn-cta-purchase text-sm font-semibold rounded-full"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Cotizar por WhatsApp</span>
            </a>
          </div>
        </section>
      </main>

      <Footer />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLd) }}
      />
    </div>
  );
}
