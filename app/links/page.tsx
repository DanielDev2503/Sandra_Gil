import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Flame, Gift, MessageCircle, Truck, Sparkles, ArrowUpRight } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Enlaces Oficiales | Sandra Gil Velas Artesanales',
  description:
    'Accede rápido al catálogo de velas de cera de soya, colección navideña, cotización de eventos por WhatsApp y envíos gratis en Bogotá y Sabana.',
  alternates: {
    canonical: 'https://sandragilvelas.com/links',
  },
  openGraph: {
    title: 'Enlaces Oficiales | Sandra Gil Velas Artesanales',
    description:
      'Taller artesanal en Bogotá · 100% cera de soya · 28 aromas · Pagos Wompi · Envío GRATIS en Bogotá y Sabana.',
    url: 'https://sandragilvelas.com/links',
    siteName: 'Sandra Gil Velas Artesanales',
    locale: 'es_CO',
    type: 'website',
  },
};

const WA_EVENTOS_URL =
  'https://wa.me/573175752029?text=Hola%20Sandra%2C%20quiero%20cotizar%20velas%20personalizadas%20para%20un%20evento';

export default function LinksPage() {
  return (
    <main className="min-h-screen bg-[#FAF8F5] text-[#3D2B10] flex flex-col items-center justify-between px-4 py-10 sm:py-14">
      <div className="w-full max-w-md mx-auto flex flex-col items-center">
        {/* Brand Header */}
        <Link
          href="/"
          className="mb-4 rounded-full p-2 bg-[#F4EFE6] border border-[#B88A32]/30 shadow-xs transition hover:scale-[1.02]"
          aria-label="Ir a la tienda Sandra Gil Velas Artesanales"
        >
          <Image
            src="/logo-sandra.webp"
            alt="Sandra Gil Velas Artesanales"
            width={88}
            height={88}
            priority
            className="w-[88px] h-[88px] object-contain"
          />
        </Link>

        <h1 className="font-serif text-2xl sm:text-[26px] font-semibold text-[#3D2B10] text-center tracking-tight">
          Sandra Gil · Velas Artesanales
        </h1>
        <p className="mt-2 text-sm text-[#5C4018] text-center leading-relaxed max-w-sm">
          Taller artesanal en Bogotá · 100% cera de soya · 28 aromas · Envío GRATIS en Bogotá y Sabana
        </p>

        {/* 4 Hierarchical Action Buttons */}
        <nav aria-label="Enlaces principales" className="w-full mt-7 space-y-3.5">
          {/* 1. Primary CTA */}
          <Link
            href="/catalogo"
            className="group w-full flex items-center justify-between gap-3 rounded-2xl bg-[#B88A32] hover:bg-[#A37628] text-white px-5 py-4 shadow-sm transition-colors"
          >
            <span className="flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5" />
              </span>
              <span className="text-left">
                <span className="block text-sm sm:text-[15px] font-semibold leading-snug">
                  Explorar Catálogo y Elegir entre 28 Aromas
                </span>
                <span className="block text-xs text-white/90 mt-0.5">
                  Velas, jabones, pebeteros y wax melts
                </span>
              </span>
            </span>
            <ArrowUpRight className="w-4 h-4 shrink-0 opacity-90 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>

          {/* 2. Seasonal Collection */}
          <Link
            href="/catalogo?temporada=navidad"
            className="group w-full flex items-center justify-between gap-3 rounded-2xl bg-[#F4EFE6] hover:bg-[#EDE4D3] border border-[#B88A32]/40 text-[#5C4018] px-5 py-4 shadow-2xs transition-colors"
          >
            <span className="flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-[#B88A32]/15 text-[#A37628] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </span>
              <span className="text-left">
                <span className="block text-sm sm:text-[15px] font-semibold leading-snug">
                  Colección Navideña y Kits de Regalo
                </span>
                <span className="block text-xs text-[#5C4018]/80 mt-0.5">
                  Edición Velitas y Navidad · Fabricación 1–2 días hábiles
                </span>
              </span>
            </span>
            <ArrowUpRight className="w-4 h-4 shrink-0 text-[#A37628] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>

          {/* 3. Custom Events WhatsApp */}
          <a
            href={WA_EVENTOS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group w-full flex items-center justify-between gap-3 rounded-2xl bg-[#F4EFE6] hover:bg-[#EDE4D3] border border-[#B88A32]/40 text-[#5C4018] px-5 py-4 shadow-2xs transition-colors"
          >
            <span className="flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-[#B88A32]/15 text-[#A37628] flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" />
              </span>
              <span className="text-left">
                <span className="block text-sm sm:text-[15px] font-semibold leading-snug">
                  Cotizar Velas Personalizadas y Eventos
                </span>
                <span className="block text-xs text-[#5C4018]/80 mt-0.5">
                  Bodas, bautizos, grados y regalos corporativos
                </span>
              </span>
            </span>
            <MessageCircle className="w-4 h-4 shrink-0 text-[#A37628] group-hover:scale-105 transition-transform" />
          </a>

          {/* 4. Shipping, Payments & Care */}
          <Link
            href="/preguntas-frecuentes"
            className="group w-full flex items-center justify-between gap-3 rounded-2xl bg-[#F4EFE6] hover:bg-[#EDE4D3] border border-[#B88A32]/40 text-[#5C4018] px-5 py-4 shadow-2xs transition-colors"
          >
            <span className="flex items-center gap-3.5">
              <span className="w-10 h-10 rounded-xl bg-[#B88A32]/15 text-[#A37628] flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </span>
              <span className="text-left">
                <span className="block text-sm sm:text-[15px] font-semibold leading-snug">
                  Envíos, Pagos Wompi y Cuidados de tu Vela
                </span>
                <span className="block text-xs text-[#5C4018]/80 mt-0.5">
                  Tiempos de entrega, Servientrega y guía de quemado
                </span>
              </span>
            </span>
            <ArrowUpRight className="w-4 h-4 shrink-0 text-[#A37628] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>
        </nav>

        {/* Trust strip & Social links */}
        <div className="w-full mt-7 pt-5 border-t border-[#B88A32]/20 text-center space-y-3">
          <p className="text-xs text-[#5C4018]/85 leading-relaxed">
            Pagos seguros con Wompi · Envío GRATIS Bogotá, Chía, Cajicá, Cota y Zipaquirá · Fabricación 1–2 días hábiles
          </p>

          <div className="flex items-center justify-center gap-3 pt-1">
            <a
              href="https://www.instagram.com/sgcandle.bta"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram @sgcandle.bta"
              className="p-2.5 min-w-[44px] min-h-[44px] rounded-full bg-[#F4EFE6] border border-[#B88A32]/30 text-[#5C4018] hover:bg-[#B88A32] hover:text-white transition-colors flex items-center justify-center"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
            <a
              href="https://www.tiktok.com/@sgcandle.bta"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok @sgcandle.bta"
              className="p-2.5 min-w-[44px] min-h-[44px] rounded-full bg-[#F4EFE6] border border-[#B88A32]/30 text-[#5C4018] hover:bg-[#B88A32] hover:text-white transition-colors flex items-center justify-center"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52V6.81a4.84 4.84 0 0 1-1-.12z" />
              </svg>
            </a>
          </div>

          <div className="pt-1">
            <Link
              href="/legal/politica-de-envios"
              className="text-[11px] text-[#5C4018]/70 hover:text-[#A37628] underline underline-offset-2"
            >
              Ver Política de Envíos y Tiempos de Entrega
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
