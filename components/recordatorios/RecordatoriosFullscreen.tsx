'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, MessageCircle, X } from 'lucide-react';
import SkeletonImage from '@/components/SkeletonImage';
import {
  EVENTOS,
  EVENTOS_BY_SLUG,
  type EventoSlug,
} from '@/lib/recordatorios-themes';
import ThemeOrnaments from './ThemeOrnaments';

export interface RecordatorioProducto {
  id: string;
  slug: string;
  nombre: string;
  descripcionCorta: string;
  precio: number | null;
  imagen: string | null;
  tiposRecordatorio: string[];
}

interface RecordatoriosFullscreenProps {
  activo: EventoSlug | null;
  productos: RecordatorioProducto[];
  onSelectEvento: (slug: EventoSlug) => void;
  onClose: () => void;
}

const WA_NUMBER = '573175752029';

const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

export default function RecordatoriosFullscreen({
  activo,
  productos,
  onSelectEvento,
  onClose,
}: RecordatoriosFullscreenProps) {
  const shouldReduceMotion = useReducedMotion();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activo) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 30);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [activo, onClose]);

  useEffect(() => {
    if (activo && dialogScrollRef.current) {
      dialogScrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activo]);

  const evento = activo ? EVENTOS_BY_SLUG[activo] : null;
  const filteredProducts = evento
    ? productos.filter((p) => p.tiposRecordatorio.includes(evento.slug))
    : [];

  return (
    <AnimatePresence>
      {evento && (
        <motion.div
          key="recordatorios-fullscreen-dialog"
          ref={dialogScrollRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="recordatorios-dialog-title"
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
          className="fixed inset-0 z-50 overflow-y-auto bg-[var(--evt-bg)] text-[var(--evt-text)]"
          style={
            {
              '--evt-bg': evento.theme.bg,
              '--evt-veil': evento.theme.veil,
              '--evt-accent': evento.theme.accent,
              '--evt-text': evento.theme.text,
              '--evt-muted': evento.theme.textMuted,
              '--evt-border': evento.theme.border,
              '--evt-badge-bg': evento.theme.badgeBg,
            } as React.CSSProperties
          }
        >
          <ThemeOrnaments
            ornament={evento.theme.ornament}
            accent={evento.theme.accent}
            veil={evento.theme.veil}
            veil2={evento.theme.veil2}
          />

          {/* Barra superior pegajosa: Volver + pestañas editoriales */}
          <div
            className="sticky top-0 z-20 backdrop-blur-md border-b"
            style={{
              backgroundColor: `${evento.theme.bg}ED`,
              borderColor: `${evento.theme.border}30`,
            }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center gap-3">
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-md text-xs uppercase tracking-wider font-semibold hover:bg-black/5 focus:outline-none focus-visible:ring-2 transition-colors cursor-pointer"
                style={{ color: evento.theme.text }}
              >
                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Volver</span>
              </button>

              <span
                aria-hidden="true"
                className="h-5 w-px bg-stone-300/80 shrink-0"
              />

              {/* Barra horizontal desplazable sin scrollbar */}
              <nav
                aria-label="Cambiar tipo de evento"
                className="min-w-0 flex-1 flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-none pr-2"
              >
                {EVENTOS.map((item) => {
                  const Icon = item.icon;
                  const isCurrent = item.slug === evento.slug;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => onSelectEvento(item.slug)}
                      aria-current={isCurrent ? 'true' : undefined}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] text-xs whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                        isCurrent ? 'font-semibold' : 'border-transparent hover:opacity-80'
                      }`}
                      style={
                        isCurrent
                          ? {
                              borderColor: evento.theme.border,
                              color: evento.theme.text,
                            }
                          : {
                              color: evento.theme.textMuted,
                            }
                      }
                    >
                      <Icon
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: isCurrent ? evento.theme.accent : '#855E16' }}
                        aria-hidden="true"
                      />
                      <span>{item.nombre}</span>
                    </button>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar vista de recordatorios"
                className="md:hidden shrink-0 p-2 min-w-[40px] min-h-[40px] rounded-md hover:bg-black/5 flex items-center justify-center cursor-pointer"
                style={{ color: evento.theme.text }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Contenido Tematizado */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {/* Cabecera Editorial del Folio */}
            <header
              className="pb-5 sm:pb-6 mb-6 sm:mb-8 border-b flex flex-col lg:flex-row lg:items-end justify-between gap-4"
              style={{ borderColor: `${evento.theme.border}33` }}
            >
              <div className="space-y-1.5 max-w-2xl">
                <p
                  className="inline-flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] font-semibold"
                  style={{ color: evento.theme.textMuted }}
                >
                  <evento.icon
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: evento.theme.accent }}
                    aria-hidden="true"
                  />
                  <span>Recordatorios · {evento.nombre}</span>
                  {evento.theme.badgeExtra && (
                    <span>· {evento.theme.badgeExtra}</span>
                  )}
                </p>

                <h2
                  id="recordatorios-dialog-title"
                  className="text-2xl sm:text-4xl font-serif font-light tracking-tight"
                  style={{ color: evento.theme.text }}
                >
                  {evento.nombre}
                </h2>

                <p
                  className="font-serif italic text-sm sm:text-base leading-relaxed"
                  style={{ color: evento.theme.textMuted }}
                >
                  &ldquo;{evento.frase}&rdquo;
                </p>
              </div>

              <div className="lg:text-right space-y-0.5 shrink-0">
                <p
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: evento.theme.text }}
                >
                  {filteredProducts.length > 0
                    ? `${filteredProducts.length} ${filteredProducts.length === 1 ? 'diseño disponible' : 'diseños disponibles'}`
                    : 'Catálogo en preparación'}
                </p>
                <p
                  className="text-xs font-light"
                  style={{ color: evento.theme.textMuted }}
                >
                  Personalización sobre diseños base · Color, aroma, etiqueta y cantidad
                </p>
              </div>
            </header>

            {/* Grid de Productos o Panel Split de Consulta */}
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                {filteredProducts.map((producto) => {
                  const waHref = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `¡Hola Sandra! Me interesan los recordatorios "${producto.nombre}" para un evento de ${evento.nombre}. Quisiera información sobre personalización y cotización.`
                  )}`;

                  return (
                    <article
                      key={producto.id}
                      className="group flex flex-col rounded-xl overflow-hidden bg-white/95 border shadow-2xs hover:shadow-md transition-shadow duration-200"
                      style={{ borderColor: `${evento.theme.border}4D` }}
                    >
                      <Link
                        href={`/productos/${producto.slug}`}
                        prefetch={false}
                        className="relative aspect-square w-full overflow-hidden bg-[#FAF8F5] block"
                      >
                        <SkeletonImage
                          src={producto.imagen}
                          alt={`Recordatorio artesanal ${producto.nombre} para ${evento.nombre} - Velas Sandra Gil Bogotá`}
                          sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span
                          className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wider font-semibold border backdrop-blur-xs"
                          style={{
                            backgroundColor: `${evento.theme.badgeBg}EE`,
                            borderColor: `${evento.theme.border}66`,
                            color: evento.theme.text,
                          }}
                        >
                          {evento.nombre}
                        </span>
                      </Link>

                      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-1.5">
                          <h3
                            className="font-serif text-lg leading-snug font-medium"
                            style={{ color: evento.theme.text }}
                          >
                            <Link
                              href={`/productos/${producto.slug}`}
                              prefetch={false}
                              className="hover:underline underline-offset-4"
                            >
                              {producto.nombre}
                            </Link>
                          </h3>

                          {producto.descripcionCorta && (
                            <p
                              className="text-xs leading-relaxed font-sans"
                              style={{ color: evento.theme.textMuted }}
                            >
                              {producto.descripcionCorta}
                            </p>
                          )}
                        </div>

                        <div
                          className="pt-3 border-t space-y-3"
                          style={{ borderColor: `${evento.theme.border}2B` }}
                        >
                          {producto.precio !== null ? (
                            <div>
                              <p
                                className="text-sm sm:text-base font-semibold font-sans"
                                style={{ color: evento.theme.text }}
                              >
                                Desde {copFormatter.format(producto.precio)} c/u
                              </p>
                              <p
                                className="text-[11px] font-sans"
                                style={{ color: evento.theme.textMuted }}
                              >
                                Precio final según cantidad y personalización
                              </p>
                            </div>
                          ) : (
                            <p
                              className="text-xs font-medium font-sans"
                              style={{ color: evento.theme.textMuted }}
                            >
                              Cotización según cantidad y personalización
                            </p>
                          )}

                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-xs uppercase tracking-wider font-bold text-white transition-opacity duration-200 hover:opacity-90"
                            style={{ backgroundColor: '#5C4018' }}
                          >
                            <MessageCircle className="w-4 h-4 shrink-0" />
                            <span>Cotizar por WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div
                className="max-w-4xl rounded-xl border bg-white/85 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
                style={{ borderColor: `${evento.theme.border}4D` }}
              >
                <div className="space-y-2 max-w-xl">
                  <h3
                    className="font-serif text-lg sm:text-xl font-medium"
                    style={{ color: evento.theme.text }}
                  >
                    Diseños base disponibles para {evento.nombre}
                  </h3>
                  <p
                    className="text-xs sm:text-sm leading-relaxed font-sans"
                    style={{ color: evento.theme.textMuted }}
                  >
                    {evento.seoCopy} Estamos preparando la galería dedicada de este evento; escríbenos y te mostramos los diseños base que podemos adaptar a tu celebración.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
                  <a
                    href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                      `¡Hola Sandra! Quisiera cotizar recordatorios para un evento de ${evento.nombre}. ¿Qué diseños base tienen disponibles?`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-full text-xs uppercase tracking-wider font-bold text-white transition-opacity duration-200 hover:opacity-90"
                    style={{ backgroundColor: '#4A3210' }}
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Consultar por WhatsApp</span>
                  </a>

                  <Link
                    href="/personalizadas"
                    prefetch={false}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-[40px] rounded-full text-xs font-medium border transition-colors hover:bg-black/5"
                    style={{
                      borderColor: `${evento.theme.border}66`,
                      color: evento.theme.text,
                    }}
                  >
                    <span>Ver catálogo de diseños base</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
