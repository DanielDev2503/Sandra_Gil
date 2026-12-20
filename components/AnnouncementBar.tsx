'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface Announcement {
  id: string;
  text: string;
  linkText?: string;
  linkHref?: string;
}

const ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'envio-gratis-express',
    text: 'Envío GRATIS en Bogotá y Sabana · Opción Express el mismo día · Paga con Nequi, PSE o Tarjeta',
    linkText: 'Envío Express →',
    linkHref: '/envio-express',
  },
  {
    id: 'marca-artesanal',
    text: '100% Cera de Soya Natural · 28 Aromas · Vertido a Mano en Bogotá',
    linkText: 'Ver catálogo →',
    linkHref: '/catalogo',
  },
  {
    id: 'personalizadas-eventos',
    text: 'Recordatorios para Bodas, Bautizos y Corporativos desde $8.000 COP c/u',
    linkText: 'Cotizar →',
    linkHref: '/personalizadas',
  },
];

export default function AnnouncementBar() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;

    let interval: ReturnType<typeof setInterval> | null = null;
    const startTimeout = setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
      interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
      }, 15000);
    }, 15000);

    return () => {
      clearTimeout(startTimeout);
      if (interval) clearInterval(interval);
    };
  }, [isPaused]);

  const item = ANNOUNCEMENTS[currentIndex];

  return (
    <div
      role="region"
      aria-label="Avisos de la tienda"
      aria-live="polite"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="relative h-10 bg-[#1C1917] text-[#FAF8F5] border-b border-stone-800 flex items-center justify-center overflow-hidden px-3 text-[11px] sm:text-xs font-light tracking-wide font-sans select-none"
    >
      <div className="w-full max-w-7xl mx-auto h-full flex items-center justify-center px-2 text-center">
        <div className="flex items-center justify-center gap-1.5 sm:gap-2 truncate max-w-full">
          <span className="truncate">{item.text}</span>
          {item.linkHref && item.linkText && (
            <Link
              href={item.linkHref}
              prefetch={false}
              className="shrink-0 text-amber-300 hover:text-amber-200 underline underline-offset-2 font-medium transition py-1.5 px-2.5 min-h-[28px] inline-flex items-center gap-0.5 ml-1"
            >
              <span>{item.linkText}</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
