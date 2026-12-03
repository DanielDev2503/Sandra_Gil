'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ArrowLeft, MessageCircle, Sparkles, X } from 'lucide-react';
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

    // Enfocar botón cerrar al abrir para navegación por teclado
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

          {/* Barra superior pegajosa: Volver + Navegación rápida de 7 eventos */}
          <div
            className="sticky top-0 z-20 backdrop-blur-md border-b"
            style={{
              backgroundColor: `${evento.theme.bg}EB`,
              borderColor: `${evento.theme.border}33`,
            }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row md:items-center gap-3">
              <div className="flex items-center justify-between gap-3 shrink-0">
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-full border text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer bg-white/90 hover:bg-white"
                  style={{
                    borderColor: `${evento.theme.border}66`,
                    color: evento.theme.text,
                  }}
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                  <span>Cerrar / Volver</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar vista de recordatorios"
                  className="md:hidden p-2.5 min-w-[44px] min-h-[44px] rounded-full border bg-white/90 flex items-center justify-center cursor-pointer"
                  style={{
                    borderColor: `${evento.theme.border}55`,
                    color: evento.theme.text,
                  }}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Barra horizontal desplazable con los 7 eventos */}
              <nav
                aria-label="Cambiar tipo de evento"
                className="min-w-0 flex-1 flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 pr-4 scrollbar-none"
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
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                        isCurrent ? 'shadow-xs font-semibold' : 'bg-white/75 hover:bg-white'
                      }`}
                      style={
                        isCurrent
                          ? {
                              backgroundColor: evento.theme.badgeBg,
                              borderColor: evento.theme.border,
                              color: evento.theme.text,
                            }
                          : {
                              borderColor: `${evento.theme.border}33`,
                              color: evento.theme.textMuted,
                            }
                      }
                    >
                      <Icon
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: isCurrent ? evento.theme.accent : '#855E16' }}
                        aria-hidden="true"
                      />
                      <span className="whitespace-nowrap">{item.nombre}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Contenido Tematizado */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
            {/* Cabecera del Evento */}
            <header className="max-w-3xl mx-auto text-center space-y-4 mb-10 sm:mb-12">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] uppercase tracking-[0.18em] font-semibold border"
                  style={{
                    backgroundColor: evento.theme.badgeBg,
                    borderColor: `${evento.theme.border}66`,
                    color: evento.theme.text,
                  }}
                >
                  <evento.icon
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: evento.theme.accent }}
                    aria-hidden="true"
                  />
                  Recordatorios · {evento.nombre}
                </span>

                {evento.theme.badgeExtra && (
                  <span
                    className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-semibold border bg-white/90"
                    style={{
                      borderColor: evento.theme.border,
                      color: evento.theme.text,
                    }}
                  >
                    <Sparkles
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: evento.theme.accent }}
                      aria-hidden="true"
                    />
                    {evento.theme.badgeExtra}
                  </span>
                )}
              </div>

              <h2
                id="recordatorios-dialog-title"
                className="text-2xl sm:text-4xl lg:text-5xl font-serif font-light tracking-tight"
                style={{ color: evento.theme.text }}
              >
                {evento.nombre}
              </h2>

              <p
                className="font-serif italic text-base sm:text-xl leading-relaxed"
                style={{ color: evento.theme.textMuted }}
              >
                &ldquo;{evento.frase}&rdquo;
              </p>

              <p
                className="text-xs sm:text-sm font-sans max-w-2xl mx-auto leading-relaxed"
                style={{ color: evento.theme.textMuted }}
              >
                {evento.seoCopy} Personaliza color, aroma, etiqueta y cantidad sobre cualquiera de estos diseños base.
              </p>
            </header>

            {/* Grid de Productos o Estado Vacío */}
            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                {filteredProducts.map((producto) => {
                  const waHref = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `¡Hola Sandra! Me interesan los recordatorios "${producto.nombre}" para un evento de ${evento.nombre}. Quisiera información sobre personalización y cotización.`
                  )}`;

                  return (
                    <article
                      key={producto.id}
                      className="group flex flex-col rounded-2xl overflow-hidden bg-white/95 border shadow-xs hover:shadow-md transition-shadow duration-200"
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
                        <div className="space-y-2">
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
                className="max-w-xl mx-auto rounded-3xl p-8 sm:p-10 text-center bg-white/90 border shadow-sm space-y-5"
                style={{ borderColor: `${evento.theme.border}55` }}
              >
                <div
                  className="w-14 h-14 mx-auto rounded-full flex items-center justify-center border"
                  style={{
                    backgroundColor: evento.theme.badgeBg,
                    borderColor: `${evento.theme.border}66`,
                  }}
                >
                  <evento.icon
                    className="w-7 h-7"
                    style={{ color: evento.theme.accent }}
                    aria-hidden="true"
                  />
                </div>

                <div className="space-y-2">
                  <h3
                    className="font-serif text-xl sm:text-2xl"
                    style={{ color: evento.theme.text }}
                  >
                    Diseños base para {evento.nombre}
                  </h3>
                  <p
                    className="text-sm leading-relaxed font-sans"
                    style={{ color: evento.theme.textMuted }}
                  >
                    Estamos preparando la colección para este evento. Escríbenos y te mostramos los diseños base que podemos adaptar a tu celebración.
                  </p>
                </div>

                <a
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `¡Hola Sandra! Quisiera cotizar recordatorios para un evento de ${evento.nombre}. ¿Qué diseños base tienen disponibles?`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[44px] rounded-full text-xs uppercase tracking-widest font-bold text-white shadow-sm transition-opacity duration-200 hover:opacity-90"
                  style={{ backgroundColor: '#5C4018' }}
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Consultar diseños por WhatsApp</span>
                </a>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
