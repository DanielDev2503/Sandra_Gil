'use client';

import React from 'react';
import Link from 'next/link';
import {
  DELIVERY_TIMELINE_SHORT,
  FREE_SHIPPING_SHORT_TEXT,
} from '@/lib/store-policies';

/**
 * Barra superior fija orientada a conversión (sin rotación que distraiga ni mensajes viejos).
 */
export default function AnnouncementBar() {
  return (
    <div
      role="region"
      aria-label="Aviso principal de envíos y pagos"
      className="relative h-8 sm:h-9 py-1 bg-[#1E1B18] text-[#FAF8F5] border-b border-stone-800 flex items-center justify-center px-2.5 sm:px-4 text-[11px] sm:text-xs font-normal tracking-wide font-sans overflow-hidden"
    >
      {/* Mobile: strictly 1 concise line */}
      <div className="sm:hidden flex items-center justify-center gap-1.5 whitespace-nowrap leading-none">
        <span>Envío GRATIS Bogotá/Sabana</span>
        <span className="text-stone-400" aria-hidden="true">·</span>
        <Link
          href="/envio-express"
          prefetch={false}
          className="text-[#F3D9A4] hover:text-white underline underline-offset-2 font-medium transition-colors whitespace-nowrap"
        >
          Express hoy
        </Link>
      </div>

      {/* Tablet & Desktop: single line with delivery window & payment */}
      <div className="hidden sm:flex w-full max-w-7xl mx-auto items-center justify-center gap-x-2 text-center leading-none whitespace-nowrap">
        <span>
          {FREE_SHIPPING_SHORT_TEXT} · Entrega {DELIVERY_TIMELINE_SHORT} (según temporada)
        </span>
        <span className="hidden lg:inline text-stone-400" aria-hidden="true">·</span>
        <span className="hidden lg:inline text-stone-200">
          Nequi, PSE y Tarjeta
        </span>
        <span className="text-stone-400" aria-hidden="true">·</span>
        <Link
          href="/envio-express"
          prefetch={false}
          className="text-[#F3D9A4] hover:text-white underline underline-offset-2 font-medium transition-colors whitespace-nowrap"
        >
          Opción Express mismo día
        </Link>
      </div>
    </div>
  );
}
