'use client';

import React, { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { EVENTOS, type EventoSlug } from '@/lib/recordatorios-themes';
import RecordatoriosFullscreen, {
  type RecordatorioProducto,
} from './recordatorios/RecordatoriosFullscreen';

const emptySubscribe = () => () => {};

interface RecordatoriosSectionProps {
  productos: RecordatorioProducto[];
  initialEvento: EventoSlug | null;
}

export default function RecordatoriosSection({
  productos,
  initialEvento,
}: RecordatoriosSectionProps) {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [activo, setActivo] = useState<EventoSlug | null>(initialEvento);
  const triggerRefs = useRef<Partial<Record<EventoSlug, HTMLButtonElement | null>>>({});
  const lastOpenedSlugRef = useRef<EventoSlug | null>(initialEvento);

  const handleOpen = useCallback((slug: EventoSlug) => {
    lastOpenedSlugRef.current = slug;
    setActivo(slug);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `?evento=${slug}`);
    }
  }, []);

  const handleClose = useCallback(() => {
    const slugToFocus = lastOpenedSlugRef.current;
    setActivo(null);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    if (slugToFocus) {
      window.setTimeout(() => {
        triggerRefs.current[slugToFocus]?.focus();
      }, 40);
    }
  }, []);

  return (
    <section
      id="recordatorios"
      aria-labelledby="recordatorios-heading"
      className="py-8 sm:py-12"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Encabezado Corto y Ligero */}
        <div className="max-w-2xl mx-auto text-center space-y-3 mb-8 sm:mb-10">
          <h2
            id="recordatorios-heading"
            className="text-2xl sm:text-3xl font-serif font-light text-[#4A3210]"
          >
            Recordatorios &amp; Detalles para tus Eventos
          </h2>
          <p className="text-sm sm:text-base text-[#5C4018] font-light leading-relaxed">
            Elaboramos recordatorios artesanales y detalles con aroma propio para tus celebraciones y momentos especiales. Selecciona tu evento para descubrir las opciones disponibles.
          </p>
        </div>

        {/* Cuadrícula de los 7 Botones de Eventos */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {EVENTOS.map((evento) => {
            const Icon = evento.icon;
            const count = productos.filter((p) =>
              p.tiposRecordatorio.includes(evento.slug)
            ).length;
            const counterLabel =
              count === 0
                ? 'Próximamente'
                : count === 1
                  ? '1 opción'
                  : `${count} opciones`;

            return (
              <button
                key={evento.slug}
                ref={(el) => {
                  triggerRefs.current[evento.slug] = el;
                }}
                type="button"
                onClick={() => handleOpen(evento.slug)}
                className="group relative flex flex-col justify-between text-left p-4 sm:p-5 rounded-2xl bg-white border border-stone-200/80 hover:border-[#B88A32] hover:-translate-y-0.5 shadow-2xs hover:shadow-md transition-all duration-200 cursor-pointer min-h-[124px]"
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center border border-stone-200/70 transition-colors duration-200"
                    style={{ backgroundColor: evento.theme.veil }}
                  >
                    <Icon
                      className="w-5 h-5"
                      style={{ color: '#855E16' }}
                      aria-hidden="true"
                    />
                  </span>

                  <ArrowUpRight
                    className="w-4 h-4 text-[#855E16] opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200 shrink-0"
                    aria-hidden="true"
                  />
                </div>

                <div className="mt-4 space-y-1">
                  <span className="block font-serif text-base sm:text-lg font-medium text-[#4A3210] leading-snug group-hover:text-[#855E16] transition-colors duration-200">
                    {evento.nombre}
                  </span>
                  <span className="block text-[11px] uppercase tracking-wider font-medium text-[#855E16]">
                    {counterLabel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Vista en Pantalla Completa Tematizada */}
      <RecordatoriosFullscreen
        activo={isClient ? activo : null}
        productos={productos}
        onSelectEvento={handleOpen}
        onClose={handleClose}
      />
    </section>
  );
}
