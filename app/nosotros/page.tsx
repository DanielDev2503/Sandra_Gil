import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, MessageCircle } from 'lucide-react';
import {
  BRAND_NAME,
  BUSINESS_HOURS,
  DELIVERY_TIMELINE_SHORT,
  WHATSAPP_NUMBER,
} from '@/lib/store-policies';

export const metadata: Metadata = {
  title: 'Taller Artesanal de Velas en Bogotá',
  description:
    'Conoce cómo elaboramos a mano cada vela de cera de soya en Bogotá: ingredientes claros, lotes pequeños, flores artesanales y 28 aromas.',
  alternates: {
    canonical: 'https://sandragilvelas.com/nosotros',
  },
  openGraph: {
    title: `Sobre Nosotros | ${BRAND_NAME}`,
    description:
      'Cómo trabajamos en nuestro taller en Bogotá: cera de soya en velas, glicerina vegetal en jabones, gel cristalino en piezas marinas y pabilos de algodón.',
    url: 'https://sandragilvelas.com/nosotros',
    siteName: BRAND_NAME,
    locale: 'es_CO',
    type: 'website',
  },
};

const WORKSHOP_PRINCIPLES = [
  {
    title: 'Cera de soya y glicerina clara',
    description:
      'Usamos 100% cera de soya para nuestras velas aromáticas y esculpidas, glicerina vegetal en jabones y gel cristalino en nuestras referencias marinas. Siempre indicamos el material real de cada pieza.',
  },
  {
    title: 'Vertido en lotes pequeños',
    description:
      'Cada pedido se prepara a mano en nuestro taller en Bogotá. Controlamos temperatura de vertido, acabado de las flores artesanales y empaque antes de despachar.',
  },
  {
    title: 'Pabilos de algodón sin plomo',
    description:
      'Para lograr una llama estable sin hollín, trabajamos con pabilos de algodón trenzado. Recomendamos recortarlos a 5 mm y no exceder 2 horas continuas de encendido.',
  },
  {
    title: '28 aromas organizados',
    description:
      'Agrupamos nuestras fragancias en cuatro familias olfativas —Relajantes, Frescos & Cítricos, Dulces & Cálidos y Florales— para que encuentres fácilmente la que va con tu espacio.',
  },
];

export default function NosotrosPage() {
  return (
    <div className="flex-1 flex flex-col min-h-screen bg-[#FAF8F5]">
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1">
        {/* Hero factual y editorial */}
        <section className="py-12 sm:py-16 border-b border-stone-200/70 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-5">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif text-[#2C2A29] leading-tight">
                  Velas hechas a mano en Bogotá, en lotes pequeños
                </h1>
                <p className="text-base text-stone-700 leading-relaxed">
                  <strong>{BRAND_NAME}</strong> es un taller artesanal en Bogotá donde formulamos, vertemos y empacamos a mano velas aromáticas, velas esculpidas, wax melts, pebeteros y jabones artesanales.
                </p>
                <p className="text-base text-stone-600 leading-relaxed">
                  No trabajamos con producción industrial ni con inventarios masivos: preparamos cada pedido cuidando el acabado de la cera, el aroma y la protección del embalaje. Por eso el tiempo estimado entre elaboración y envío es de{' '}
                  <strong>{DELIVERY_TIMELINE_SHORT}</strong> (puede variar según temporada).
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <Link
                    href="/catalogo"
                    prefetch={false}
                    className="inline-flex items-center gap-2 px-6 py-3 min-h-[46px] rounded-full btn-cta-purchase text-sm font-semibold"
                  >
                    <span>Explorar catálogo</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/personalizadas"
                    prefetch={false}
                    className="inline-flex items-center gap-2 px-6 py-3 min-h-[46px] rounded-full border border-stone-300 text-[#2C2A29] hover:border-[#2E4A3B] text-sm font-semibold transition-colors"
                  >
                    <span>Ver diseños base</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#EFECE6] border border-stone-200/80">
                  <Image
                    src="/images/taller-vertido.webp"
                    alt="Manos vertiendo cera de soya artesanal en frasco de vidrio en el taller de Sandra Gil en Bogotá"
                    fill
                    unoptimized
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cómo trabajamos */}
        <section className="py-12 sm:py-16 bg-[#FAF8F5] border-b border-stone-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 order-2 lg:order-1">
                <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#EFECE6] border border-stone-200/80">
                  <Image
                    src="/images/taller-bogota.webp"
                    alt="Mesa del taller de Sandra Gil Velas Artesanales con piezas terminadas y frascos de esencias"
                    fill
                    unoptimized
                    loading="lazy"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
                <h2 className="font-serif text-2xl sm:text-3xl text-[#2C2A29]">
                  Qué usamos y cómo trabajamos
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {WORKSHOP_PRINCIPLES.map((item) => (
                    <div
                      key={item.title}
                      className="bg-white rounded-xl border border-stone-200/80 p-5 space-y-2"
                    >
                      <h3 className="font-serif text-lg text-[#2C2A29]">{item.title}</h3>
                      <p className="text-sm text-stone-600 leading-relaxed">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Talleres y pedidos especiales */}
        <section className="py-12 sm:py-16 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-xl bg-[#23201E] text-[#FAF8F5] p-7 sm:p-10 space-y-5 text-center">
              <h2 className="font-serif text-2xl sm:text-3xl text-[#FAF8F5]">
                Talleres presenciales y pedidos para eventos
              </h2>
              <p className="text-base text-stone-300 leading-relaxed max-w-2xl mx-auto">
                También organizamos talleres prácticos de elaboración de velas en Bogotá y producimos recordatorios personalizados sobre nuestros diseños base para bodas, bautizos, baby showers y regalos corporativos.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    'Hola Sandra, quiero información sobre los talleres presenciales o pedidos para eventos.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[46px] rounded-full btn-cta-purchase text-sm font-semibold w-full sm:w-auto"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Escribir por WhatsApp</span>
                </a>
              </div>
              <p className="text-xs text-stone-400">
                Atención: {BUSINESS_HOURS} · Bogotá D.C., Colombia
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
