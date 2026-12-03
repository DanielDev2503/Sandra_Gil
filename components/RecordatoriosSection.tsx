'use client';

import React, { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight, MessageCircle } from 'lucide-react';
import { EVENTOS, type EventoSlug } from '@/lib/recordatorios-themes';
import RecordatoriosFullscreen, {
  type RecordatorioProducto,
} from './recordatorios/RecordatoriosFullscreen';

const emptySubscribe = () => () => {};
const WA_NUMBER = '573175752029';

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
      className="py-5 sm:py-7"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Encabezado compacto en barra */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5 mb-4 pb-2.5 border-b border-stone-200/70">
          <h2
            id="recordatorios-heading"
            className="text-lg sm:text-xl font-serif text-[#4A3210]"
          >
            Recordatorios &amp; Detalles para tus Eventos
          </h2>
          <p className="text-xs text-[#5C4018] font-light">
            Selecciona tu celebración para explorar los diseños disponibles.
          </p>
        </div>

        {/* Índice editorial unificado de 2 columnas (7 eventos + 1 celda atelier = 8 celdas balanceadas) */}
        <div className="grid grid-cols-1 md:grid-cols-2 border border-stone-300/70 rounded-xl overflow-hidden bg-white">
          {EVENTOS.map((evento) => {
            const Icon = evento.icon;
            const eventProducts = productos.filter((p) =>
              p.tiposRecordatorio.includes(evento.slug)
            );
            const count = eventProducts.length;
            const counterLabel =
              count === 0
                ? 'Bajo cotización'
                : count === 1
                  ? '1 opción'
                  : `${count} opciones`;

            return (
              <article
                key={evento.slug}
                className="relative group p-4 sm:px-5 sm:py-4 border-b border-stone-200/80 md:odd:border-r transition-colors duration-150 hover:bg-[#FAF8F5]"
              >
                {/* Franja sutil izquierda al pasar el cursor */}
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-0 bottom-0 w-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                  style={{ backgroundColor: evento.theme.border }}
                />

                <div className="flex items-start gap-3.5">
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center border border-stone-200/70 shrink-0 mt-0.5"
                    style={{ backgroundColor: evento.theme.veil }}
                  >
                    <Icon
                      className="w-4 h-4 text-[#855E16]"
                      aria-hidden="true"
                    />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <button
                        ref={(el) => {
                          triggerRefs.current[evento.slug] = el;
                        }}
                        type="button"
                        onClick={() => handleOpen(evento.slug)}
                        className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#855E16] rounded-sm after:absolute after:inset-0 cursor-pointer"
                      >
                        <h3 className="font-serif text-base sm:text-[1.05rem] font-medium text-[#4A3210] leading-snug group-hover:text-[#855E16] transition-colors">
                          {evento.nombre}
                        </h3>
                      </button>

                      <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider font-medium text-[#855E16] shrink-0">
                        <span>{counterLabel}</span>
                        <ChevronRight
                          className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-150"
                          aria-hidden="true"
                        />
                      </span>
                    </div>

                    <p className="text-xs text-[#5C4018] font-light leading-relaxed mt-1">
                      {evento.seoCopy}
                    </p>

                    {eventProducts.length > 0 && (
                      <ul className="relative z-10 flex flex-wrap gap-1.5 mt-2.5">
                        {eventProducts.slice(0, 4).map((prod) => (
                          <li key={prod.id}>
                            <Link
                              href={`/productos/${prod.slug}`}
                              prefetch={false}
                              className="inline-block text-[11px] font-medium text-[#855E16] bg-[#FAF8F5] hover:bg-[#F4EFE6] border border-[#B88A32]/40 rounded-full px-2.5 py-0.5 transition-colors"
                            >
                              {prod.nombre}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

          {/* 8ª celda: Panel de consulta directa del taller (equilibra la cuadrícula 2×4) */}
          <div className="bg-[#2C2A29] text-[#FAF8F5] p-4 sm:px-5 sm:py-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-[0.18em] text-amber-300 font-semibold">
                Cotización por volumen · Bogotá y Colombia
              </p>
              <h3 className="font-serif text-base sm:text-[1.05rem] font-light text-white leading-snug">
                ¿Tienes fecha definida para tu celebración?
              </h3>
              <p className="text-xs text-stone-300 font-light leading-relaxed">
                Elige cualquier diseño base de nuestro catálogo y coordina colores, aromas, etiqueta personalizada y tiempos de entrega.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                  '¡Hola Sandra! Tengo una fecha definida para un evento y quisiera cotizar recordatorios sobre sus diseños base.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-full bg-amber-400 hover:bg-amber-300 text-stone-950 text-[11px] uppercase tracking-wider font-bold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Cotizar por WhatsApp</span>
              </a>

              <Link
                href="/personalizadas"
                prefetch={false}
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-200 hover:text-white transition-colors"
              >
                <span>Catálogo base</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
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
