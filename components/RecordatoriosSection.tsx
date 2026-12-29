'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
} from 'lucide-react';
import PersonalizadasProductCard from '@/components/PersonalizadasProductCard';
import {
  EVENTOS,
  EVENTOS_BY_SLUG,
  isEventoSlug,
  type EventoSlug,
} from '@/lib/recordatorios-themes';

const WA_NUMBER = '573175752029';

export interface RecordatorioCatalogProducto {
  id: string;
  slug: string;
  nombre: string;
  descripcionCorta: string;
  precio: number | null;
  imagen: string | null;
  aroma: string | null;
  esBajoPedido: boolean;
  esRecordatorio: boolean;
  tiposRecordatorio: string[];
}

interface RecordatoriosSectionProps {
  productos: RecordatorioCatalogProducto[];
  aromas: string[];
  initialEvento?: EventoSlug | null;
}

function RecordatoriosSearchParamsSync({
  onSyncEvento,
}: {
  onSyncEvento: (evento: EventoSlug | null) => void;
}) {
  const searchParams = useSearchParams();
  const rawEvento = searchParams.get('evento');

  useEffect(() => {
    onSyncEvento(isEventoSlug(rawEvento) ? rawEvento : null);
  }, [rawEvento, onSyncEvento]);

  return null;
}

export default function RecordatoriosSection({
  productos,
  aromas,
  initialEvento = null,
}: RecordatoriosSectionProps) {
  const [selectedEvento, setSelectedEvento] = useState<string>(
    initialEvento || 'TODOS'
  );
  const handleSyncEvento = useCallback((evento: EventoSlug | null) => {
    setSelectedEvento(evento || 'TODOS');
  }, []);
  const filterBarRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = filterBarRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    let rafId = 0;
    const scheduleCheck = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(updateScrollButtons);
    };

    scheduleCheck();
    const el = filterBarRef.current;
    el?.addEventListener('scroll', scheduleCheck, { passive: true });
    window.addEventListener('resize', scheduleCheck, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      el?.removeEventListener('scroll', scheduleCheck);
      window.removeEventListener('resize', scheduleCheck);
    };
  }, [updateScrollButtons]);

  const handleSelectEvento = (nextEvento: string) => {
    setSelectedEvento(nextEvento);
    if (typeof window !== 'undefined') {
      const nextUrl =
        nextEvento === 'TODOS'
          ? window.location.pathname
          : `${window.location.pathname}?evento=${encodeURIComponent(nextEvento)}`;
      window.history.replaceState(null, '', nextUrl);
    }
  };

  const filteredProducts = useMemo(() => {
    if (selectedEvento === 'TODOS') return productos;
    return productos.filter(
      (p) =>
        Array.isArray(p.tiposRecordatorio) &&
        p.tiposRecordatorio.includes(selectedEvento)
    );
  }, [productos, selectedEvento]);

  const activeEvento =
    selectedEvento !== 'TODOS'
      ? EVENTOS_BY_SLUG[selectedEvento as EventoSlug] ?? null
      : null;

  return (
    <section
      id="recordatorios"
      aria-label="Recordatorios y detalles para tus eventos"
      className="py-5 sm:py-7 overflow-x-hidden"
    >
      <Suspense fallback={null}>
        <RecordatoriosSearchParamsSync onSyncEvento={handleSyncEvento} />
      </Suspense>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Barra de Filtros Limpia (Sin Iconos) con Flechas Horizontales */}
        <div className="relative flex items-center mt-2 sm:mt-4 mb-6">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() =>
                filterBarRef.current?.scrollBy({ left: -240, behavior: 'smooth' })
              }
              aria-label="Desplazar celebraciones a la izquierda"
              className="absolute left-0 z-20 w-8 h-8 rounded-full bg-white/95 text-stone-700 shadow-md border border-stone-200/80 flex items-center justify-center hover:bg-stone-50 hover:text-[#B8862D] transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <div
            ref={filterBarRef}
            role="group"
            aria-label="Filtrar recordatorios por celebración"
            className="flex items-center gap-2 overflow-x-auto scroll-smooth scrollbar-none py-1 px-1 w-full"
          >
            <button
              type="button"
              aria-pressed={selectedEvento === 'TODOS'}
              onClick={() => handleSelectEvento('TODOS')}
              className={`px-4 py-2 rounded-xl border text-xs whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                selectedEvento === 'TODOS'
                  ? 'bg-stone-900 text-white border-stone-900 font-medium shadow-2xs'
                  : 'bg-white text-stone-700 border-stone-200/80 hover:border-[#B8862D]/60 hover:bg-[#FAF8F5]'
              }`}
            >
              Todos los diseños
            </button>

            {EVENTOS.map((evento) => {
              const isActive = selectedEvento === evento.slug;
              return (
                <button
                  key={evento.slug}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() =>
                    handleSelectEvento(isActive ? 'TODOS' : evento.slug)
                  }
                  className={`px-4 py-2 rounded-xl border text-xs font-serif whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-amber-50/90 text-amber-950 border-[#B8862D] font-semibold shadow-2xs'
                      : 'bg-white text-stone-800 border-stone-200/80 hover:border-[#B8862D]/60 hover:bg-[#FAF8F5]'
                  }`}
                >
                  {evento.nombre}
                </button>
              );
            })}
          </div>

          {canScrollRight && (
            <button
              type="button"
              onClick={() =>
                filterBarRef.current?.scrollBy({ left: 240, behavior: 'smooth' })
              }
              aria-label="Desplazar celebraciones a la derecha"
              className="absolute right-0 z-20 w-8 h-8 rounded-full bg-white/95 text-stone-700 shadow-md border border-stone-200/80 flex items-center justify-center hover:bg-stone-50 hover:text-[#B8862D] transition-all cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Cuadrícula de Productos Estilo Velas Personalizadas o Estado Vacío */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-3.5 lg:gap-4">
            {filteredProducts.map((product, idx) => (
              <PersonalizadasProductCard
                key={product.id}
                product={{
                  id: product.id,
                  slug: product.slug,
                  nombre: product.nombre,
                  aroma: product.aroma,
                  url_imagen: product.imagen,
                }}
                priority={idx < 2}
                aromasList={aromas}
                eventoLabel={activeEvento ? activeEvento.nombre : null}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white/80 border border-stone-200/80 rounded-2xl py-12 px-6 text-center max-w-xl mx-auto my-6">
            <p className="font-serif text-lg sm:text-xl text-stone-900 mb-2">
              {selectedEvento === 'TODOS'
                ? 'Próximamente nuevos diseños de recordatorios'
                : 'Aún no hay diseños asignados a esta celebración'}
            </p>
            <p className="text-xs sm:text-sm text-stone-500 font-light leading-relaxed mb-6">
              Personalizamos cualquiera de nuestros diseños base en color, aroma y etiqueta para tu evento. Escríbenos y armamos una propuesta a tu medida.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {selectedEvento !== 'TODOS' && (
                <button
                  type="button"
                  onClick={() => handleSelectEvento('TODOS')}
                  className="px-4 py-2 rounded-full border border-stone-300 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
                >
                  Ver todas las categorías
                </button>
              )}
              <a
                href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                  selectedEvento !== 'TODOS'
                    ? `Hola Sandra, me gustaría cotizar recordatorios personalizados para ${
                        activeEvento?.nombre || 'mi evento'
                      }.`
                    : 'Hola Sandra, me gustaría cotizar recordatorios personalizados para un evento.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2 rounded-full bg-[#B8862D] hover:bg-[#A37424] text-white text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                Cotizar por WhatsApp &rarr;
              </a>
            </div>
          </div>
        )}

        {/* Banner Oscuro de Cotización por Volumen */}
        <div className="bg-stone-900 text-[#FAF8F5] rounded-2xl p-6 sm:p-8 mt-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-[10px] uppercase tracking-[0.18em] text-amber-300 font-semibold">
              Cotización por volumen · Bogotá y Colombia
            </p>
            <h3 className="font-serif text-lg sm:text-xl font-light text-white leading-snug">
              ¿Tienes fecha definida para tu celebración?
            </h3>
            <p className="text-xs sm:text-sm text-stone-300 font-light leading-relaxed">
              Elige cualquier diseño base de nuestro catálogo y coordina colores, aromas, etiqueta personalizada y tiempos de entrega.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <a
              href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                activeEvento
                  ? `¡Hola Sandra! Tengo una fecha definida para ${activeEvento.nombre} y quisiera cotizar recordatorios sobre sus diseños base.`
                  : '¡Hola Sandra! Tengo una fecha definida para un evento y quisiera cotizar recordatorios sobre sus diseños base.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-full bg-[#D4A359] hover:bg-[#c69348] text-stone-950 text-[11px] uppercase tracking-wider font-bold transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>COTIZAR POR WHATSAPP</span>
            </a>

            <Link
              href="/personalizadas"
              prefetch={false}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-200 hover:text-white transition-colors"
            >
              <span>Catálogo base</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
