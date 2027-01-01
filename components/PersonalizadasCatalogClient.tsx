'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import SkeletonImage from '@/components/SkeletonImage';
import { Search, MessageCircle, X } from 'lucide-react';
import { buildProductImageAlt, formatProductTitle } from '@/lib/catalog-config';
import { AROMAS, formatAromaLabel, groupAromasByFamily } from '@/lib/aromas';
import { WHATSAPP_NUMBER } from '@/lib/store-policies';
import { trackWhatsAppClick } from '@/lib/analytics';

export interface PersonalizadaCatalogItem {
  id: string;
  slug: string;
  nombre: string;
  descripcion?: string | null;
  precio?: number | null;
  aroma?: string | null;
  url_imagen?: string | null;
  imagenes?: string[];
  tiposRecordatorio?: string[];
}

const OCCASION_FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'bodas', label: 'Bodas' },
  { id: 'bautizos', label: 'Bautizos' },
  { id: 'baby-shower', label: 'Baby Shower' },
  { id: 'infantil', label: 'Infantil' },
  { id: 'floral', label: 'Floral' },
  { id: 'corporativos', label: 'Corporativos' },
] as const;

const GROUPED_AROMAS = groupAromasByFamily(AROMAS);
const UNIT_RANGES = ['x6 unidades', 'x12 unidades', 'x24 unidades', '50+ unidades'] as const;

function matchesOccasion(item: PersonalizadaCatalogItem, occasion: string): boolean {
  if (occasion === 'todos') return true;
  const hay = `${item.nombre} ${item.descripcion || ''} ${(item.tiposRecordatorio || []).join(' ')}`.toLowerCase();
  if (occasion === 'bodas') return /boda|novia|pareja|coraz|amor|rosa|peon|anillo/.test(hay);
  if (occasion === 'bautizos') return /bautizo|angel|ángel|querub|virgen|cruz|comuni|beb[eé]|celeste/.test(hay);
  if (occasion === 'baby-shower') return /baby|beb[eé]|osito|pie|cuna|elefante|nube|chupete|angel|ángel|pastel/.test(hay);
  if (occasion === 'infantil') return /osito|hipop|le[oó]n|elefante|unicornio|dinosaur|conejo|perrito|gatito|niñ/.test(hay);
  if (occasion === 'floral') return /flor|rosa|peon|tulip|margarita|girasol|bouquet|bot[aá]nic|lavanda|jard[ií]n/.test(hay);
  if (occasion === 'corporativos') return /corporativ|envase|cuenco|geom|minimal|cilindr|set|caja|lujo/.test(hay) || (item.tiposRecordatorio || []).includes('corporativos');
  return true;
}

export default function PersonalizadasCatalogClient({
  products,
}: {
  products: PersonalizadaCatalogItem[];
}) {
  const [search, setSearch] = useState('');
  const [occasion, setOccasion] = useState<string>('todos');
  const [selectedProduct, setSelectedProduct] = useState<PersonalizadaCatalogItem | null>(null);
  const [quoteAroma, setQuoteAroma] = useState<string>(AROMAS[0]);
  const [quoteColor, setQuoteColor] = useState('');
  const [quoteQty, setQuoteQty] = useState<string>(UNIT_RANGES[1]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!matchesOccasion(p, occasion)) return false;
      if (!q) return true;
      return `${p.nombre} ${p.descripcion || ''}`.toLowerCase().includes(q);
    });
  }, [products, occasion, search]);

  const openQuoteModal = (p: PersonalizadaCatalogItem) => {
    setSelectedProduct(p);
    setQuoteAroma(p.aroma && AROMAS.some((a) => a.toLowerCase() === p.aroma!.toLowerCase()) ? p.aroma : AROMAS[0]);
    setQuoteColor('');
    setQuoteQty(UNIT_RANGES[1]);
  };

  const modalTitle = selectedProduct ? formatProductTitle(selectedProduct.nombre) : '';
  const modalWaUrl = selectedProduct
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
        `Hola Sandra, quiero cotizar el diseño base "${modalTitle}".\n- Aroma: ${formatAromaLabel(quoteAroma)}\n- Color deseado: ${quoteColor.trim() || 'A definir contigo'}\n- Cantidad estimada: ${quoteQty}`
      )}`
    : '#';

  return (
    <div className="space-y-3.5">
      {/* Search + Occasion filter bar (compact single row on desktop) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 md:gap-4 pb-3 border-b border-stone-200/80">
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none py-0.5">
          {OCCASION_FILTERS.map((f) => {
            const active = occasion === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setOccasion(f.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2E4A3B] text-white'
                    : 'bg-white border border-stone-200 text-[#2C2A29] hover:border-[#2E4A3B]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden lg:inline text-xs text-stone-500 whitespace-nowrap price-tabular">
            <strong className="text-[#2C2A29]">{filtered.length}</strong> / {products.length} modelos
          </span>
          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar diseño base..."
              aria-label="Buscar diseño base"
              className="w-full h-9 pl-9 pr-8 rounded-full bg-white border border-stone-300 text-xs sm:text-sm text-[#2C2A29] placeholder:text-stone-500 focus:outline-none focus:border-[#2E4A3B]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-500 hover:text-[#2C2A29] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="lg:hidden text-xs text-stone-500">
        Mostrando <strong className="text-[#2C2A29]">{filtered.length}</strong> de {products.length} diseños base
      </p>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-stone-200 p-10 text-center space-y-3">
          <p className="font-serif text-lg text-[#2C2A29]">No encontramos diseños con ese filtro.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setOccasion('todos');
            }}
            className="px-5 py-2.5 rounded-full bg-[#2E4A3B] text-white text-sm font-semibold cursor-pointer"
          >
            Ver todos los diseños
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {filtered.map((product, idx) => {
            const title = formatProductTitle(product.nombre);
            const img = product.imagenes?.[0] || product.url_imagen;
            return (
              <article
                key={product.id}
                className="group bg-white rounded-xl border border-stone-200/80 overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <Link
                    href={`/productos/${product.slug}`}
                    prefetch={false}
                    className="relative block aspect-square bg-[#EFECE6] overflow-hidden"
                  >
                    <SkeletonImage
                      src={img}
                      alt={buildProductImageAlt(product, 'diseño base personalizable')}
                      priority={idx < 4}
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>
                  <div className="p-2.5 sm:p-3.5">
                    <Link href={`/productos/${product.slug}`} prefetch={false}>
                      <h3 className="font-serif text-sm sm:text-base text-[#2C2A29] leading-snug line-clamp-2 group-hover:text-[#2E4A3B] transition-colors">
                        {title}
                      </h3>
                    </Link>
                    {typeof product.precio === 'number' && product.precio > 0 && (
                      <p className="text-xs sm:text-sm font-semibold text-[#5C4018] mt-1 price-tabular">
                        Desde ${product.precio.toLocaleString('es-CO')} COP
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-2.5 pb-2.5 sm:px-3.5 sm:pb-3.5">
                  <button
                    type="button"
                    onClick={() => openQuoteModal(product)}
                    className="w-full min-h-[40px] rounded-full btn-cta-purchase text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                    <span>Cotizar</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Clean Quote Modal */}
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quote-modal-title"
          className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="bg-[#FAF8F5] rounded-2xl border border-stone-200 max-w-md w-full p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#855E16]">
                  Cotización personalizada
                </p>
                <h2 id="quote-modal-title" className="font-serif text-xl text-[#2C2A29] mt-0.5">
                  {modalTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Cerrar cotizador"
                className="p-2 rounded-full hover:bg-stone-200/70 text-stone-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="quote-aroma" className="block text-sm font-medium text-[#2C2A29] mb-1">
                  Aroma
                </label>
                <select
                  id="quote-aroma"
                  value={quoteAroma}
                  onChange={(e) => setQuoteAroma(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg bg-white border border-stone-300 text-sm text-[#2C2A29]"
                >
                  {GROUPED_AROMAS.map(({ family, items }) => (
                    <optgroup key={family.id} label={family.label}>
                      {items.map((a) => (
                        <option key={a} value={a}>
                          {formatAromaLabel(a)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="quote-color" className="block text-sm font-medium text-[#2C2A29] mb-1">
                  Color deseado (opcional)
                </label>
                <input
                  id="quote-color"
                  type="text"
                  value={quoteColor}
                  onChange={(e) => setQuoteColor(e.target.value)}
                  placeholder="Ej: Marfil, palo de rosa, verde salvia..."
                  className="w-full h-11 px-3 rounded-lg bg-white border border-stone-300 text-sm text-[#2C2A29]"
                />
              </div>

              <div>
                <label htmlFor="quote-qty" className="block text-sm font-medium text-[#2C2A29] mb-1">
                  Rango de unidades
                </label>
                <select
                  id="quote-qty"
                  value={quoteQty}
                  onChange={(e) => setQuoteQty(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg bg-white border border-stone-300 text-sm text-[#2C2A29]"
                >
                  {UNIT_RANGES.map((qty) => (
                    <option key={qty} value={qty}>
                      {qty}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <a
              href={modalWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                trackWhatsAppClick('personalizadas_modal_quote', modalTitle);
                setSelectedProduct(null);
              }}
              className="w-full min-h-[48px] rounded-full btn-cta-purchase text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Enviar cotización por WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
