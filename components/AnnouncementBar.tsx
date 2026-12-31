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
      className="relative min-h-9 py-1.5 bg-[#1E1B18] text-[#FAF8F5] border-b border-stone-800 flex items-center justify-center px-3 text-[11px] sm:text-xs font-normal tracking-wide font-sans"
    >
      <div className="w-full max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center leading-snug">
        <span>
          {FREE_SHIPPING_SHORT_TEXT} · Entrega {DELIVERY_TIMELINE_SHORT} (según temporada)
        </span>
        <span className="hidden md:inline text-stone-400" aria-hidden="true">·</span>
        <span className="hidden md:inline text-stone-200">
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
