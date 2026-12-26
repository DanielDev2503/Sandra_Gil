'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import SkeletonImage from '@/components/SkeletonImage';
import { MessageCircle, Sparkles } from 'lucide-react';
import {
  AROMAS,
  formatAromaLabel,
  groupAromasByFamily,
} from '@/lib/aromas';
import {
  buildProductImageAlt,
  formatProductTitle,
} from '@/lib/catalog-config';
import { trackAromaSelect, trackWhatsAppClick } from '@/lib/analytics';

const WA_NUMBER = '573175752029';
const ESTIMATED_QTYS = ['x6 unidades', 'x12 unidades', 'x24 unidades', '50+ unidades'] as const;

export interface PersonalizadaProductItem {
  id: string;
  slug: string;
  nombre: string;
  descripcion?: string | null;
  aroma?: string | null;
  url_imagen?: string | null;
  imagenes?: string[];
}

export default function PersonalizadasProductCard({
  product,
  priority = false,
  aromasList = AROMAS,
  eventoLabel,
}: {
  product: PersonalizadaProductItem;
  priority?: boolean;
  aromasList?: readonly string[];
  eventoLabel?: string | null;
}) {
  const displayName = formatProductTitle(product.nombre);
  const groupedAromas = useMemo(
    () => groupAromasByFamily(aromasList),
    [aromasList]
  );

  const matchedInitialAroma = (() => {
    if (!product.aroma) return aromasList[0] ?? AROMAS[0];
    const trimmed = product.aroma.trim();
    const match = aromasList.find(
      (a) => a.toLowerCase() === trimmed.toLowerCase()
    );
    return match ?? trimmed;
  })();

  const [selectedAroma, setSelectedAroma] = useState<string>(matchedInitialAroma);
  const [estimatedQty, setEstimatedQty] = useState<string>(ESTIMATED_QTYS[1]);
  const [showOptions, setShowOptions] = useState(false);

  const displayImage =
    product.imagenes && product.imagenes.length > 0
      ? product.imagenes[0]
      : product.url_imagen;

  const currentAroma = product.aroma;
  const isRecordatorioMode = eventoLabel !== undefined;
  const aromaDisplay = formatAromaLabel(selectedAroma) || 'a elección';
  const waMessage = isRecordatorioMode
    ? `Hola Sandra, me interesa cotizar recordatorios del diseño "${displayName}"${
        eventoLabel ? ` para ${eventoLabel}` : ''
      } · Aroma: ${aromaDisplay} · Cantidad estimada: ${estimatedQty}.`
    : `Hola Sandra, quiero cotizar el diseño base "${displayName}" · Aroma: ${aromaDisplay} · Cantidad estimada: ${estimatedQty}`;
  const waLink = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(waMessage)}`;

  return (
    <div className="bg-white rounded-xl border border-stone-200/70 p-2.5 sm:p-3 flex flex-col justify-between hover:shadow-md transition-shadow group">
      <div>
        {/* Imagen cuadrada compacta */}
        <Link
          href={`/productos/${product.slug}`}
          prefetch={false}
          className="aspect-square w-full rounded-lg overflow-hidden relative mb-2 block bg-stone-100 group/img"
          aria-label={`Ver detalles de ${displayName}`}
        >
          <SkeletonImage
            src={displayImage ?? ''}
            alt={buildProductImageAlt(product, 'diseño base personalizable')}
            className="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
            fill
            priority={priority}
            sizes="(max-width: 640px) 23vw, (max-width: 1024px) 18vw, 180px"
          />

          {/* Badge superior discreto */}
          <div className="absolute top-2 left-2 z-10 pointer-events-none">
            <span className="bg-white/90 backdrop-blur-xs text-brand-brown border border-brand-gold/30 text-[9px] uppercase px-2 py-0.5 rounded-full font-medium shadow-2xs flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 text-brand-gold shrink-0" />
              Bajo Pedido
            </span>
          </div>
        </Link>

        {/* Título limpio */}
        <Link href={`/productos/${product.slug}`} prefetch={false} className="block group/title">
          <h3 className="font-serif text-xs sm:text-sm text-stone-900 truncate mb-1.5 group-hover/title:text-brand-brown transition-colors">
            {displayName}
          </h3>
        </Link>

        {/* Selector de Aroma agrupado por familias */}
        <select
          aria-label={`Seleccionar aroma para ${displayName}`}
          value={selectedAroma}
          onFocus={() => setShowOptions(true)}
          onMouseEnter={() => setShowOptions(true)}
          onTouchStart={() => setShowOptions(true)}
          onPointerDown={() => setShowOptions(true)}
          onChange={(e) => {
            setSelectedAroma(e.target.value);
            trackAromaSelect(
              e.target.value,
              isRecordatorioMode ? 'recordatorios_card' : 'personalizadas_card',
              displayName
            );
          }}
          className="w-full text-[10px] py-1 px-2 rounded-full border border-stone-200 bg-[#FAF8F5] mb-1.5 truncate text-stone-700 focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          {showOptions ? (
            <>
              {currentAroma &&
                !aromasList.some(
                  (a) => a.toLowerCase() === currentAroma.toLowerCase()
                ) && (
                  <option value={currentAroma}>
                    {formatAromaLabel(currentAroma)}
                  </option>
                )}
              {groupedAromas.map(({ family, items }) => (
                <optgroup key={family.id} label={family.label}>
                  {items.map((a) => (
                    <option key={a} value={a}>
                      {formatAromaLabel(a)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </>
          ) : (
            <option value={selectedAroma}>{aromaDisplay}</option>
          )}
        </select>

        {/* Selector compacto de cantidad estimada */}
        <select
          aria-label={`Cantidad estimada para ${displayName}`}
          value={estimatedQty}
          onChange={(e) => setEstimatedQty(e.target.value)}
          className="w-full text-[10px] py-1 px-2 rounded-full border border-stone-200 bg-white mb-2 truncate text-stone-700 focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          {ESTIMATED_QTYS.map((qty) => (
            <option key={qty} value={qty}>
              {qty}
            </option>
          ))}
        </select>
      </div>

      {/* Botón de Acción Cotiza por WhatsApp */}
      <div className="pt-1 border-t border-stone-100">
        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            const qtyNum = parseInt(estimatedQty.replace(/\D/g, ''), 10) || 12;
            trackWhatsAppClick(
              isRecordatorioMode ? 'recordatorios_card' : 'personalizadas_card',
              displayName,
              qtyNum * 8000
            );
          }}
          aria-label={`Cotizar ${displayName} por WhatsApp`}
          className="w-full rounded-full py-1.5 px-2 text-[10px] sm:text-xs font-medium text-amber-950 bg-amber-50/90 border border-amber-300 hover:bg-amber-100 flex items-center justify-center gap-1 transition-colors cursor-pointer active:scale-98 shadow-2xs"
        >
          <MessageCircle className="w-3.5 h-3.5 text-amber-800 shrink-0" />
          <span className="truncate">
            {isRecordatorioMode ? 'Cotizar por WhatsApp' : 'Cotizar'}
          </span>
        </a>
      </div>
    </div>
  );
}

/**
 * Grilla progresiva para velas bajo pedido: renderiza las primeras 12 tarjetas al inicio
 * y expande el resto únicamente al primer scroll o interacción para mantener CLS 0.
 */
export function PersonalizadasProductGrid({
  products,
}: {
  products: PersonalizadaProductItem[];
}) {
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    if (visibleCount >= products.length) return;

    const expandAll = () => {
      setVisibleCount(products.length);
    };

    const events: (keyof WindowEventMap)[] = ['scroll', 'wheel', 'touchmove', 'pointerdown', 'keydown'];
    events.forEach((ev) => window.addEventListener(ev, expandAll, { once: true, passive: true }));

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, expandAll));
    };
  }, [visibleCount, products.length]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-3.5 lg:gap-4">
      {products.slice(0, visibleCount).map((product, idx) => (
        <PersonalizadasProductCard key={product.id} product={product} priority={idx === 0} />
      ))}
    </div>
  );
}
