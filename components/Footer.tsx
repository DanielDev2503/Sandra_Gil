'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MapPin, Clock, Phone } from 'lucide-react';
import {
  BRAND_NAME,
  BUSINESS_HOURS,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  TIKTOK_HANDLE,
  TIKTOK_URL,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from '@/lib/store-policies';

const WA_LINK = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  'Hola Sandra, me gustaría obtener información sobre tus velas artesanales.'
)}`;

interface FooterLink {
  href: string;
  label: string;
  exact?: boolean;
}

const TIENDA_LINKS: FooterLink[] = [
  { href: '/', label: 'Inicio', exact: true },
  { href: '/catalogo', label: 'Catálogo Completo', exact: true },
  { href: '/catalogo/velas-en-envase', label: 'Velas en Envase' },
  { href: '/catalogo/velas-esculpidas', label: 'Velas Esculpidas' },
  { href: '/catalogo/wax-melts', label: 'Wax Melts' },
  { href: '/catalogo/pebeteros', label: 'Pebeteros' },
  { href: '/catalogo/jabones-artesanales', label: 'Jabones Artesanales' },
];

const OCASIONES_LINKS: FooterLink[] = [
  { href: '/personalizadas', label: 'Velas Personalizadas' },
  { href: '/recordatorios', label: 'Recordatorios para Eventos', exact: true },
  { href: '/recordatorios/bautizos', label: 'Recordatorios para Bautizos' },
  { href: '/recordatorios/bodas', label: 'Recordatorios para Bodas' },
  { href: '/recordatorios/baby-shower-y-primera-comunion', label: 'Baby Shower y Comunión' },
  { href: '/regalos-corporativos', label: 'Regalos Corporativos' },
  { href: '/regalos-a-domicilio-bogota', label: 'Regalos a Domicilio Bogotá' },
  { href: '/envio-express', label: 'Envío Express en Bogotá' },
  { href: '/nosotros', label: 'Nosotros' },
  { href: '/preguntas-frecuentes', label: 'Preguntas Frecuentes' },
];

const LEGAL_LINKS: FooterLink[] = [
  { href: '/legal/politica-de-envios', label: 'Política de Envíos', exact: true },
  { href: '/legal/politica-de-devoluciones', label: 'Política de Devoluciones', exact: true },
  { href: '/legal/aviso-legal', label: 'Aviso Legal', exact: true },
  { href: '/legal/politica-de-privacidad', label: 'Política de Privacidad', exact: true },
  { href: '/legal/politica-de-cookies', label: 'Política de Cookies', exact: true },
  { href: '/legal/terminos-y-condiciones', label: 'Términos y Condiciones', exact: true },
];

export default function Footer() {
  const pathname = usePathname();

  const isLinkActive = (link: FooterLink): boolean => {
    if (link.exact || link.href === '/') {
      return pathname === link.href;
    }
    return pathname.startsWith(link.href);
  };

  return (
    <footer className="bg-[#23201E] text-[#FAF8F5] border-t border-stone-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 sm:pb-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 pb-10 border-b border-stone-800">
          {/* Column 1: Brand */}
          <div className="space-y-4">
            <Link href="/" prefetch={false} className="inline-flex items-center gap-2.5">
              <Image
                src="/logo-sandra.webp"
                alt={BRAND_NAME}
                width={48}
                height={48}
                unoptimized
                className="object-contain w-12 h-12"
              />
              <span className="font-serif text-lg text-[#FAF8F5]">Sandra Gil</span>
            </Link>
            <p className="text-sm text-stone-300 max-w-xs leading-relaxed">
              Velas decorativas y aromáticas elaboradas a mano en Bogotá con cera de soya natural, flores artesanales y 28 aromas.
            </p>
            <div className="flex items-start gap-2 text-xs text-stone-300">
              <MapPin className="w-4 h-4 text-[#F3D9A4] shrink-0 mt-0.5" aria-hidden="true" />
              <span>Bogotá D.C., Colombia · Envío gratis en Bogotá y Sabana</span>
            </div>
          </div>

          {/* Column 2: Tienda */}
          <div className="space-y-3.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#F3D9A4]">
              Tienda
            </h2>
            <ul className="space-y-2.5 text-sm">
              {TIENDA_LINKS.map((link) => {
                const active = isLinkActive(link);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      prefetch={false}
                      className={`transition-colors ${
                        active ? 'text-[#F3D9A4] font-medium' : 'text-stone-300 hover:text-white'
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Column 3: Ocasiones & Regalos */}
          <div className="space-y-3.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#F3D9A4]">
              Ocasiones y Ayuda
            </h2>
            <ul className="space-y-2 text-sm">
              {OCASIONES_LINKS.map((link) => {
                const active = isLinkActive(link);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      prefetch={false}
                      className={`transition-colors ${
                        active ? 'text-[#F3D9A4] font-medium' : 'text-stone-300 hover:text-white'
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Column 4: Legal */}
          <div className="space-y-3.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#F3D9A4]">
              Legal
            </h2>
            <ul className="space-y-2.5 text-sm">
              {LEGAL_LINKS.map((link) => {
                const active = isLinkActive(link);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      prefetch={false}
                      className={`transition-colors ${
                        active ? 'text-[#F3D9A4] font-medium' : 'text-stone-300 hover:text-white'
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Column 5: Contact */}
          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#F3D9A4]">
              Contacto
            </h2>
            <div className="space-y-2.5 text-sm text-stone-300">
              <a
                href={WA_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-white transition-colors"
                aria-label={`Escribir por WhatsApp al ${WHATSAPP_DISPLAY}`}
              >
                <Phone className="w-4 h-4 text-[#F3D9A4] shrink-0" aria-hidden="true" />
                <span>WhatsApp: {WHATSAPP_DISPLAY}</span>
              </a>
              <div className="flex items-start gap-2 text-xs text-stone-300">
                <Clock className="w-4 h-4 text-[#F3D9A4] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{BUSINESS_HOURS}</span>
              </div>
              <p className="text-xs text-stone-400 leading-relaxed pt-1">
                Instagram: {INSTAGRAM_HANDLE} · TikTok: {TIKTOK_HANDLE}
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 min-w-[44px] min-h-[44px] rounded-full bg-stone-800 text-stone-200 hover:text-white hover:bg-[#2E4A3B] transition flex items-center justify-center"
                aria-label={`Seguir a Sandra Gil en Instagram (${INSTAGRAM_HANDLE})`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href={TIKTOK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 min-w-[44px] min-h-[44px] rounded-full bg-stone-800 text-stone-200 hover:text-white hover:bg-[#2E4A3B] transition flex items-center justify-center"
                aria-label={`Seguir a Sandra Gil en TikTok (${TIKTOK_HANDLE})`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52V6.81a4.84 4.84 0 0 1-1-.12z" />
                </svg>
              </a>
              <a
                href={WA_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 min-w-[44px] min-h-[44px] rounded-full bg-stone-800 text-stone-200 hover:text-white hover:bg-[#0F7A38] transition flex items-center justify-center"
                aria-label="Contactar por WhatsApp"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                  <path d="M11.999 2.001C6.476 2.001 2.001 6.476 2.001 12c0 1.763.463 3.414 1.272 4.848L2 22l5.306-1.243A9.954 9.954 0 0 0 12 22c5.523 0 9.999-4.477 9.999-10S17.523 2.001 12 2.001zm0 1.8A8.197 8.197 0 0 1 20.2 12c0 4.52-3.678 8.2-8.2 8.2a8.163 8.163 0 0 1-4.167-1.137l-.299-.181-3.101.727.766-2.999-.197-.31A8.163 8.163 0 0 1 3.8 12C3.8 7.48 7.478 3.8 12 3.8z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-300 gap-3">
          <p>© {new Date().getFullYear()} {BRAND_NAME}. Todos los derechos reservados.</p>
          <p>Hecho a mano en Bogotá, Colombia.</p>
        </div>
      </div>
    </footer>
  );
}
