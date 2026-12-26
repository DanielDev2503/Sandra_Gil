import React from 'react';
import Link from 'next/link';
import { Sparkles, Star, MessageCircle, ShieldCheck, Truck, Flame, ArrowRight } from 'lucide-react';
import Header from './Header';
import HeroBannerCarousel from './HeroBannerCarousel';
import HomeTypeCarousels, { GroupedProducts, ColeccionCarousel, CarouselProduct } from './HomeTypeCarousels';
import SensoryWorkshopSection from './SensoryWorkshopSection';
import CandleFinderQuiz, { type QuizProduct } from './CandleFinderQuiz';
import Footer from './Footer';
import CandleGlowPulse from './CandleGlowPulse';
import { CATEGORY_CONFIGS } from '@/lib/catalog-config';
import { TrackedCtaLink, TrackedWhatsAppLink } from './TrackedWhatsAppLink';

const WA_NUMBER = '573175752029';

interface ResenaItem {
  id: string;
  autor: string;
  calificacion: number;
  comentario: string;
  creado_en: string | Date;
  producto?: {
    nombre: string;
    slug: string;
  } | null;
}

interface StoreShellProps {
  groupedProducts: GroupedProducts;
  masVendidos?: CarouselProduct[];
  quizProducts?: QuizProduct[];
  colecciones?: ColeccionCarousel[];
  categoryOrder?: (keyof GroupedProducts)[];
  resenas?: ResenaItem[];
}

export default function StoreShell({
  groupedProducts,
  masVendidos = [],
  quizProducts = [],
  colecciones,
  categoryOrder,
  resenas = [],
}: StoreShellProps) {
  return (
    <div className="flex-1 flex flex-col min-h-screen bg-[#FAF8F5]">
      {/* Navigation Header */}
      <Header />

      <main className="flex-1 flex flex-col">
        {/* 1. Hero Banner Carousel editorial e-commerce */}
        <HeroBannerCarousel />

        {/* 1a. Barra compacta de confianza e intención urgente (móvil + desktop) */}
        <section
          aria-label="Beneficios de compra rápida"
          className="bg-[#F4EFE6] border-b border-[#B88A32]/25 py-2.5 sm:py-3"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] sm:text-xs text-[#4A3210]">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Truck className="w-3.5 h-3.5 text-[#855E16] shrink-0" aria-hidden="true" />
                <span>Envío Gratis Bogotá y Sabana</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Flame className="w-3.5 h-3.5 text-[#855E16] shrink-0" aria-hidden="true" />
                <span>100% Cera de Soya</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-[#855E16] shrink-0" aria-hidden="true" />
                <span>Paga con Nequi, PSE o Tarjeta</span>
              </span>
            </div>
            <TrackedCtaLink
              href="/envio-express"
              ctaName="home_trust_bar_express"
              className="inline-flex items-center justify-center gap-1 font-semibold text-[#855E16] hover:text-[#4A3210] underline underline-offset-4 decoration-[#B88A32]/60 shrink-0"
            >
              <span>¿Lo necesitas hoy? Envío Express</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </TrackedCtaLink>
          </div>
        </section>

        {/* 1b. Accesos rápidos a las 5 categorías limpias */}
        <section
          aria-label="Categorías principales"
          className="bg-white border-b border-stone-200/70 py-5 sm:py-6"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {CATEGORY_CONFIGS.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/catalogo/${cat.slug}`}
                  prefetch={false}
                  className="group rounded-2xl bg-[#FAF8F5] hover:bg-[#F4EFE6] border border-[#B88A32]/25 hover:border-[#B88A32] p-3.5 sm:p-4 transition flex flex-col justify-between gap-2"
                >
                  <div>
                    <h2 className="font-serif text-sm sm:text-base text-[#4A3210] group-hover:text-[#855E16] transition-colors">
                      {cat.label}
                    </h2>
                    <p className="text-[11px] text-stone-600 font-light mt-0.5 line-clamp-2">
                      {cat.shortDesc}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold text-[#855E16]">
                    <span>Explorar</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Dynamic Carousels by Product Type (Más Vendidos primero) */}
        <HomeTypeCarousels
          groupedProducts={groupedProducts}
          masVendidos={masVendidos}
          colecciones={colecciones}
          categoryOrder={categoryOrder}
        />

        {/* 3. Buscador Guiado de 3 pasos */}
        {quizProducts.length >= 3 && <CandleFinderQuiz products={quizProducts} />}

        {/* 4. SECCIÓN DE ALTO TICKET: "Velas Personalizadas y Eventos" */}
        <section className="bg-[#2C2A29] text-[#FAF8F5] py-8 sm:py-12 relative overflow-hidden border-b border-stone-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">

              <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-stone-800/80 rounded-full border border-amber-300/30">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span className="text-[10px] uppercase tracking-[0.2em] text-amber-300 font-bold font-sans">
                    Recordatorios Exclusivos & Regalos Corporativos
                  </span>
                </div>

                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-light tracking-tight leading-tight">
                  Velas Personalizadas para{' '}
                  <span className="italic text-amber-300">Bodas, Bautizos & Eventos</span>
                </h2>

                <p className="text-stone-300 text-sm sm:text-base font-light font-sans max-w-xl mx-auto lg:mx-0 leading-relaxed">
                  Elige uno de nuestros diseños base y lo adaptamos a tu celebración en Bogotá y la Sabana: etiquetas con nombres y fechas, colores, aroma insignia y empaque listo para regalar.
                </p>

                <div className="pt-2 flex flex-col sm:flex-row gap-3.5 justify-center lg:justify-start">
                  <TrackedCtaLink
                    href="/recordatorios"
                    ctaName="home_eventos_recordatorios"
                    className="px-8 py-4 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs uppercase tracking-widest font-bold rounded-full transition-all duration-300 shadow-md text-center flex items-center justify-center gap-2"
                  >
                    <span>Ver Recordatorios para Eventos →</span>
                  </TrackedCtaLink>
                  <TrackedWhatsAppLink
                    href={`https://wa.me/${WA_NUMBER}?text=Hola%20Sandra,%20me%20gustar%C3%ADa%20cotizar%20velas%20personalizadas%20para%20un%20evento%20en%20Bogot%C3%A1`}
                    context="home_eventos_section"
                    estimatedValue={96000}
                    className="px-8 py-4 bg-stone-800 hover:bg-stone-700 border border-stone-600 text-white text-xs uppercase tracking-widest font-semibold rounded-full transition-all duration-300 text-center flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4 text-amber-400" />
                    <span>Asesoría Directa por WhatsApp</span>
                  </TrackedWhatsAppLink>
                </div>
              </div>

              <div className="lg:col-span-5 flex justify-center">
                <div className="relative w-full max-w-sm aspect-square rounded-2xl overflow-hidden border border-brand-gold/30 shadow-2xl bg-stone-800 p-6 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider text-amber-300 font-bold">
                      Taller Bogotá
                    </span>
                    <CandleGlowPulse size="sm">
                      <Sparkles className="w-4 h-4 text-amber-300" />
                    </CandleGlowPulse>
                  </div>

                  <div className="space-y-3 my-auto text-center py-4">
                    <p className="font-serif text-2xl text-white font-light">
                      &ldquo;El recuerdo de tu boda merece perdurar en la memoria con un aroma inolvidable.&rdquo;
                    </p>
                    <p className="text-xs text-amber-300 font-sans tracking-wide">
                      — Sandra Gil Artesana
                    </p>
                  </div>

                  <div className="pt-4 border-t border-stone-700 flex items-center justify-between text-xs text-stone-300">
                    <span>Despachos en Bogotá & Colombia</span>
                    <span className="text-amber-400 font-medium">100% Cera de Soya</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* 5. Sensory Workshops & Experiences */}
        <SensoryWorkshopSection />

        {/* 6. SECCIÓN DE PRUEBA SOCIAL (Solo reseñas reales; si no hay aún, garantías verificables honestas) */}
        <section className="bg-white py-8 sm:py-12 border-b border-brand-gold/15">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {resenas.length > 0 ? (
              <>
                <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 rounded-full border border-amber-200/80 mb-3 text-amber-800">
                    <div className="flex text-amber-400">
                      {'★★★★★'}
                    </div>
                    <span className="text-[10px] uppercase tracking-widest font-bold font-sans ml-1">
                      Opiniones de Clientes
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif font-light text-stone-900">
                    Experiencias Reales de Nuestros Clientes
                  </h2>
                  <div className="w-12 h-[1px] bg-brand-gold mx-auto mt-3 mb-4" />
                  <p className="text-stone-500 text-xs sm:text-sm font-sans font-light">
                    Opiniones compartidas directamente en las fichas de producto por compradores en Bogotá y Colombia.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 font-sans">
                  {resenas.map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-[#FAF8F5] p-6 rounded-xl border border-brand-gold/20 shadow-xs flex flex-col justify-between hover:border-brand-gold/50 transition-colors"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex text-amber-400 text-sm">
                            {Array.from({ length: rev.calificacion || 5 }).map((_, i) => (
                              <Star key={i} className="w-3.5 h-3.5 fill-current" />
                            ))}
                          </div>
                          <span className="text-[10px] text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 font-medium">
                            Reseña Real
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-stone-700 font-light leading-relaxed italic">
                          &ldquo;{rev.comentario}&rdquo;
                        </p>
                      </div>

                      <div className="pt-4 mt-4 border-t border-brand-gold/15">
                        <p className="text-xs font-semibold text-stone-900">{rev.autor}</p>
                        {rev.producto?.slug && rev.producto?.nombre && (
                          <Link
                            href={`/productos/${rev.producto.slug}`}
                            prefetch={false}
                            className="text-[10px] text-[#855E16] font-medium mt-0.5 hover:underline inline-block"
                          >
                            {rev.producto.nombre}
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#855E16] font-bold font-sans">
                    Compromiso Artesanal &amp; Confianza
                  </span>
                  <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif font-light text-stone-900 mt-1">
                    Compra Segura desde Nuestro Taller en Bogotá
                  </h2>
                  <div className="w-12 h-[1px] bg-brand-gold mx-auto mt-3 mb-4" />
                  <p className="text-stone-600 text-xs sm:text-sm font-sans font-light">
                    Cada pedido se prepara a mano en lotes pequeños con transparencia total en ingredientes, envío y garantía.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-sans">
                  <div className="bg-[#FAF8F5] p-6 rounded-xl border border-[#B88A32]/25 space-y-2.5">
                    <Flame className="w-5 h-5 text-[#855E16]" aria-hidden="true" />
                    <h3 className="font-serif text-lg text-[#4A3210]">100% Cera de Soya</h3>
                    <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed">
                      Sin parafina ni plomo, decoradas con flores artesanales y disponibles en 28 aromas agrupados por familia olfativa.
                    </p>
                  </div>
                  <div className="bg-[#FAF8F5] p-6 rounded-xl border border-[#B88A32]/25 space-y-2.5">
                    <Truck className="w-5 h-5 text-[#855E16]" aria-hidden="true" />
                    <h3 className="font-serif text-lg text-[#4A3210]">Envío Gratis en Bogotá</h3>
                    <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed">
                      $0 COP en Bogotá D.C., Chía, Cajicá, Cota y Zipaquirá. Envíos nacionales con Servientrega ($9.000 COP) y opción Express mismo día.
                    </p>
                  </div>
                  <div className="bg-[#FAF8F5] p-6 rounded-xl border border-[#B88A32]/25 space-y-2.5">
                    <ShieldCheck className="w-5 h-5 text-[#855E16]" aria-hidden="true" />
                    <h3 className="font-serif text-lg text-[#4A3210]">Pagos Protegidos Wompi</h3>
                    <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed">
                      Paga seguro con Nequi, Daviplata, PSE o tarjetas vía Bancolombia. Garantía por daños de transporte reportando en 48 horas.
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </main>


      {/* Brand Footer */}
      <Footer />
    </div>
  );
}
