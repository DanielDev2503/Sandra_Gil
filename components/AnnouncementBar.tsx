'use client';

import React, { useState, useCallback } from 'react';
import Link from 'next/link';
import { Pause, Play } from 'lucide-react';
import { useAutoplayRotation } from '@/hooks/useAutoplayRotation';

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

const ANNOUNCEMENT_INTERVAL_MS = 15000;

export default function AnnouncementBar() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');

  const advanceAnnouncement = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
  }, []);

  const { isManuallyPaused, togglePause, containerProps } = useAutoplayRotation({
    intervalMs: ANNOUNCEMENT_INTERVAL_MS,
    onAdvance: advanceAnnouncement,
  });

  const handleTogglePause = () => {
    const nextPaused = togglePause();
    setStatusMessage(nextPaused ? 'Avisos pausados' : 'Avisos reanudados');
  };

  const item = ANNOUNCEMENTS[currentIndex];
  const pauseLabel = isManuallyPaused ? 'Reanudar avisos' : 'Pausar avisos';

  return (
    <div
      role="region"
      aria-label="Avisos de la tienda"
      {...containerProps}
      className="relative h-10 bg-[#1C1917] text-[#FAF8F5] border-b border-stone-800 flex items-center justify-center overflow-hidden px-3 text-[11px] sm:text-xs font-light tracking-wide font-sans select-none"
    >
      <div className="w-full max-w-7xl mx-auto h-full flex items-center justify-between gap-2 px-1 sm:px-2">
        <div className="flex-1 min-w-0 flex items-center justify-center gap-1.5 sm:gap-2 text-center">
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

        <button
          type="button"
          onClick={handleTogglePause}
          aria-label={pauseLabel}
          aria-pressed={isManuallyPaused}
          title={pauseLabel}
          className="shrink-0 w-7 h-7 min-w-[28px] min-h-[28px] rounded-full border border-stone-700/80 bg-stone-800/80 hover:bg-stone-700 text-[#FAF8F5] hover:text-amber-200 inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-1 focus-visible:ring-offset-[#1C1917]"
        >
          {isManuallyPaused ? (
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          ) : (
            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {statusMessage}
      </span>
    </div>
  );
}
