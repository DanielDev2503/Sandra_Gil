'use client';

import React, { Suspense, useState, useMemo, useCallback, useEffect, useRef, useId } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AccessibleOverlay, { AccessibleOverlayClose } from '@/components/AccessibleOverlay';
import DisclosureSection from '@/components/ui/DisclosureSection';
import LiveRegion from '@/components/ui/LiveRegion';
import { useCartActions } from '@/context/CartContext';
import {
  Eye,
  X,
  SlidersHorizontal,
  ChevronDown,
  RotateCcw,
  Search,
  MessageCircle,
} from 'lucide-react';
import {
  trackSearch,
  trackSelectItem,
  trackViewItemList,
  trackWhatsAppClick,
} from '@/lib/analytics';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import SkeletonImage from '@/components/SkeletonImage';
import {
  AROMAS,
  formatAromaLabel,
  groupAromasByFamily,
} from '@/lib/aromas';
import {
  buildProductImageAlt,
  formatProductTitle,
  getCategoryByDbTipo,
  type CategoryConfig,
} from '@/lib/catalog-config';
import { getComboMeta } from '@/lib/combos';
import type { CatalogFacets, CatalogPageResult } from '@/lib/catalog-query';

export type TipoProducto = 'VELA' | 'VELA_ENVASE' | 'VELA_ESCULPIDA' | 'JABON' | 'pebetero' | 'waxmell';

export interface Product {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  tipo?: TipoProducto | string | null;
  aroma?: string | null;
  material?: string | null;
  dimensiones?: string | null;
  precio: number | null;
  esBajoPedido: boolean;
  stock: number;
  url_imagen: string | null;
  imagenes?: string[];
  activo: boolean;
  temporada?: string | null;
}

interface CatalogShellProps {
  products: Product[];
  initialSearchParams?: {
    tipo?: string;
    temporada?: string;
    aroma?: string;
    material?: string;
  };
  initialFacets?: CatalogFacets;
  initialTotalCount?: number;
  initialHasMore?: boolean;
  lockedCategory?: CategoryConfig;
}

/**
 * Normaliza una cadena eliminando tildes/diacríticos y convirtiendo a minúsculas.
 */
export const normalize = (str?: string | null): string =>
  str ? str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim() : '';

/**
 * Slugs conocidos de velas bajo pedido que deben excluirse absolutamente del catálogo general
 */
const BAJO_PEDIDO_SLUGS = [
  'bicicleta-vintage-con-flores',
  'bouquet-botanico-esculpido',
  'cofre-botanico-esculpido',
  'leon-esculpido-melao',
];

/**
 * Determina si un producto es exclusivamente bajo pedido
 */
export const isBajoPedido = (product: {
  esBajoPedido?: boolean | null;
  slug?: string | null;
}): boolean => {
  if (product.esBajoPedido) return true;
  if (!product.slug) return false;
  return BAJO_PEDIDO_SLUGS.includes(product.slug.toLowerCase().trim());
};

/**
 * Determina si un producto es un jabón artesanal.
 */
export function isSoapProduct(product: {
  tipo?: string | null;
  nombre?: string | null;
  material?: string | null;
  descripcion?: string | null;
}): boolean {
  if (product.tipo) {
    const normTipo = normalize(product.tipo);
    if (normTipo.includes('jabon') || normTipo.includes('soap')) return true;
    if (normTipo.includes('vela') || normTipo.includes('candle') || normTipo === 'pebetero' || normTipo === 'waxmell') return false;
  }
  const text = normalize(`${product.nombre || ''} ${product.material || ''} ${product.descripcion || ''}`);
  return text.includes('jabon') || text.includes('soap');
}

/**
 * Determina si un producto es una vela artesanal.
 */
export function isCandleProduct(product: {
  tipo?: string | null;
  nombre?: string | null;
  material?: string | null;
  descripcion?: string | null;
}): boolean {
  if (product.tipo) {
    const normTipo = normalize(product.tipo);
    if (normTipo.includes('vela') || normTipo.includes('candle')) return true;
    if (normTipo.includes('jabon') || normTipo.includes('soap') || normTipo === 'pebetero' || normTipo === 'waxmell') return false;
  }
  const text = normalize(`${product.nombre || ''} ${product.material || ''} ${product.descripcion || ''}`);
  if (text.includes('vela') || text.includes('candle')) return true;
  return !isSoapProduct(product);
}

/**
 * Definiciones oficiales de categorías en el catálogo (Venta Directa)
 */
const CATEGORY_DEFINITIONS = [
  { id: 'VELA_ENVASE', label: 'Velas en Envase' },
  { id: 'VELA_ESCULPIDA', label: 'Velas Esculpidas' },
  { id: 'JABON', label: 'Jabones Artesanales' },
  { id: 'pebetero', label: 'Pebeteros' },
  { id: 'waxmell', label: 'Wax Melts' },
] as const;

const GROUPED_AROMAS = groupAromasByFamily(AROMAS);

function parseValidUrlTypes(raw: string): string[] {
  if (!raw) return [];
  const validIds: string[] = CATEGORY_DEFINITIONS.map((c) => c.id);
  const aliases: Record<string, string> = {
    'velas-en-envase': 'VELA_ENVASE',
    'velas-esculpidas': 'VELA_ESCULPIDA',
    'jabones-artesanales': 'JABON',
    pebeteros: 'pebetero',
    'wax-melts': 'waxmell',
    waxmelt: 'waxmell',
    wax_melt: 'waxmell',
    vela: 'VELA_ESCULPIDA',
  };
  return raw
    .split(',')
    .map((t) => {
      const trimmed = t.trim().toLowerCase();
      if (aliases[trimmed]) return aliases[trimmed];
      return validIds.find((id) => id.toLowerCase() === trimmed) ?? '';
    })
    .filter(Boolean);
}

interface CatalogProductCardProps {
  product: Product;
  priority?: boolean;
}

/**
 * Tarjeta de producto compacta adaptada a cuadrícula de 4 columnas en desktop y 2 columnas en mobile.
 */
export const CatalogProductCard = React.memo(function CatalogProductCard({
  product,
  priority = false,
}: CatalogProductCardProps) {
  const { addToCart } = useCartActions();
  const [hovered, setHovered] = useState(false);

  const soap = isSoapProduct(product);
  const displayName = formatProductTitle(product.nombre);
  const combo = getComboMeta(product.slug);
  const defaultAroma = soap ? null : product.aroma?.trim() || AROMAS[0];
  const analyticsItem = {
    id: product.id,
    name: displayName,
    category: getCategoryByDbTipo(product.tipo).label,
    price: product.precio ?? 0,
  };

  const isOutOfStock = !product.esBajoPedido && typeof product.stock === 'number' && product.stock <= 0;
  const isLowStock = !combo && product.stock > 0 && product.stock <= 5;
  const displayImage =
    product.imagenes && product.imagenes.length > 0 ? product.imagenes[0] : product.url_imagen;

  const handleAddToCart = () => {
    addToCart(
      {
        ...product,
        nombre: displayName,
        url_imagen: displayImage,
        aroma: defaultAroma,
      },
      1,
      defaultAroma || undefined
    );
  };

  return (
    <article
      className="group bg-white rounded-xl border border-stone-200/80 overflow-hidden flex flex-col justify-between hover:shadow-md transition-all duration-200"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div>
        {/* 1. Foto limpia (máx. 1 badge discreto en esquina) */}
        <Link
          href={`/productos/${product.slug}`}
          prefetch={false}
          onClick={() => trackSelectItem('catalog_grid', analyticsItem)}
          className="relative aspect-square w-full block overflow-hidden bg-[#EFECE6]"
        >
          <SkeletonImage
            src={displayImage ?? ''}
            alt={buildProductImageAlt(product)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            priority={priority}
          />

          {(isOutOfStock || combo || isLowStock) && (
            <span
              className={`absolute top-2.5 left-2.5 z-10 pointer-events-none px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                isOutOfStock
                  ? 'bg-stone-800 text-white'
                  : combo
                  ? 'bg-[#2E4A3B] text-white'
                  : 'bg-[#F4EFE6]/95 text-[#5C4018] border border-[#B88A32]/40'
              }`}
            >
              {isOutOfStock ? 'Agotado' : combo ? combo.savingsBadge : `Últimas ${product.stock}`}
            </span>
          )}

          {hovered && (
            <div className="absolute inset-0 bg-stone-950/15 hidden sm:flex items-center justify-center">
              <span className="bg-white/95 text-[#2C2A29] text-xs font-semibold px-3.5 py-2 rounded-full shadow-sm inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" /> Ver producto
              </span>
            </div>
          )}
        </Link>

        {/* 2. Título + 3. Precio limpio */}
        <div className="p-3.5 sm:p-4 space-y-1.5">
          <Link
            href={`/productos/${product.slug}`}
            prefetch={false}
            onClick={() => trackSelectItem('catalog_grid', analyticsItem)}
            className="block group/title"
          >
            <h3 className="font-serif text-base text-[#2C2A29] leading-snug line-clamp-2 group-hover/title:text-[#2E4A3B] transition-colors">
              {displayName}
            </h3>
          </Link>

          <div className="flex items-baseline gap-2 flex-wrap">
            <p className="font-sans text-base font-semibold text-[#2C2A29] price-tabular">
              ${(product.precio ?? 0).toLocaleString('es-CO')} COP
            </p>
            {combo && (
              <span className="text-xs text-stone-500 line-through price-tabular">
                ${combo.compareAtPrice.toLocaleString('es-CO')}
              </span>
            )}
          </div>
          {combo && (
            <p className="text-xs text-[#2E4A3B] font-medium">
              Ahorras ${combo.savingsAmount.toLocaleString('es-CO')} · {combo.includedItems.length} beneficios
            </p>
          )}
        </div>
      </div>

      {/* 4. Compra en 1 clic + enlace secundario para cambiar aroma */}
      <div className="px-3.5 pb-3.5 sm:px-4 sm:pb-4 space-y-2">
        {isOutOfStock ? (
          <Link
            href={`/productos/${product.slug}`}
            prefetch={false}
            onClick={() => trackSelectItem('catalog_grid', analyticsItem)}
            className="w-full min-h-[42px] rounded-full border border-stone-300 text-stone-600 text-sm font-medium inline-flex items-center justify-center"
          >
            Agotado
          </Link>
        ) : soap || combo ? (
          <button
            type="button"
            onClick={handleAddToCart}
            className="w-full min-h-[42px] rounded-full text-sm font-semibold btn-cta-purchase cursor-pointer inline-flex items-center justify-center"
          >
            Agregar
          </button>
        ) : (
          <>
            {defaultAroma && (
              <p className="text-xs text-stone-600 truncate">
                Aroma: <span className="font-medium text-[#2C2A29]">{formatAromaLabel(defaultAroma)}</span>
              </p>
            )}
            <button
              type="button"
              onClick={handleAddToCart}
              className="w-full min-h-[42px] rounded-full text-sm font-semibold btn-cta-purchase cursor-pointer inline-flex items-center justify-center"
            >
              Agregar
            </button>
            <Link
              href={`/productos/${product.slug}`}
              prefetch={false}
              onClick={() => trackSelectItem('catalog_grid', analyticsItem)}
              className="block text-center text-xs font-medium text-[#5C4018] hover:text-[#2E4A3B] underline underline-offset-4 py-0.5"
            >
              Cambiar aroma
            </Link>
          </>
        )}
      </div>
    </article>
  );
});

export { CatalogProductCard as ProductCard };

interface CatalogUrlParamsSnapshot {
  tipo: string;
  temporada: string;
  aroma: string;
  material: string;
  q: string;
  queryString: string;
}

function CatalogSearchParamsSync({
  onSyncParams,
}: {
  onSyncParams: (snapshot: CatalogUrlParamsSnapshot) => void;
}) {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    onSyncParams({
      tipo: params.get('tipo') || '',
      temporada: params.get('temporada') || '',
      aroma: params.get('aroma') || '',
      material: params.get('material') || '',
      q: params.get('q') || '',
      queryString,
    });
  }, [queryString, onSyncParams]);

  return null;
}

export default function CatalogShell({
  products,
  initialSearchParams,
  initialFacets,
  initialTotalCount,
  initialHasMore,
  lockedCategory,
}: CatalogShellProps) {
  const router = useRouter();
  const isServerPaginated = Boolean(initialFacets);

  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(12);
  const [hasInteracted, setHasInteracted] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // ── 1. FILTRADO ESTRICTO EN EL SHELL: EXCLUSIÓN DE BAJO PEDIDO ───────
  const directProducts = useMemo(
    () => products.filter((p) => !isBajoPedido(p)),
    [products]
  );

  // ── 2. RANGOS ABSOLUTOS Y METADATOS EXTRAÍDOS (O CALCULADOS EN SERVIDOR) ─
  const { minPriceAbsolute, maxPriceAbsolute } = useMemo(() => {
    if (initialFacets) {
      return {
        minPriceAbsolute: initialFacets.minPriceAbsolute,
        maxPriceAbsolute: initialFacets.maxPriceAbsolute,
      };
    }
    const validPrices = directProducts
      .map((p) => p.precio)
      .filter((pr): pr is number => typeof pr === 'number' && pr > 0);
    if (validPrices.length === 0) return { minPriceAbsolute: 0, maxPriceAbsolute: 120000 };
    return {
      minPriceAbsolute: Math.floor(Math.min(...validPrices)),
      maxPriceAbsolute: Math.ceil(Math.max(...validPrices)),
    };
  }, [initialFacets, directProducts]);

  // Contadores dinámicos por Categoría / Tipo (Excluyendo bajo pedido)
  const categoryCounts = useMemo(() => {
    if (initialFacets) return initialFacets.categoryCounts;
    let envase = 0;
    let esculpida = 0;
    let jabon = 0;
    let pebetero = 0;
    let waxmell = 0;

    for (const p of directProducts) {
      const tipoLower = p.tipo?.toLowerCase();
      if (tipoLower === 'pebetero') {
        pebetero++;
      } else if (tipoLower === 'waxmell') {
        waxmell++;
      } else if (p.tipo === 'VELA_ENVASE') {
        envase++;
      } else if (p.tipo === 'JABON' || isSoapProduct(p)) {
        jabon++;
      } else {
        esculpida++;
      }
    }

    return {
      VELA_ENVASE: envase,
      VELA_ESCULPIDA: esculpida,
      JABON: jabon,
      pebetero,
      waxmell,
    };
  }, [initialFacets, directProducts]);

  // Contadores dinámicos por Temporada (Excluyendo bajo pedido)
  const temporadaCounts = useMemo(() => {
    if (initialFacets) return initialFacets.temporadaCounts;
    return {
      TODAS: directProducts.length,
      navidad: directProducts.filter((p) => p.temporada === 'navidad').length,
      otono: directProducts.filter((p) => p.temporada === 'otono').length,
      amor_amistad: directProducts.filter((p) => p.temporada === 'amor_amistad').length,
      primavera: directProducts.filter((p) => p.temporada === 'primavera').length,
    };
  }, [initialFacets, directProducts]);

  // Lista dinámica de aromas únicos con conteo
  const aromaList = useMemo(() => {
    if (initialFacets) return initialFacets.aromaList;
    const map = new Map<string, number>();
    for (const p of directProducts) {
      const raw = p.aroma?.trim();
      if (raw) {
        map.set(raw, (map.get(raw) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [initialFacets, directProducts]);

  // Lista dinámica de materiales únicos con conteo
  const materialList = useMemo(() => {
    if (initialFacets) return initialFacets.materialList;
    const map = new Map<string, number>();
    for (const p of directProducts) {
      const raw = p.material?.trim();
      if (raw) {
        map.set(raw, (map.get(raw) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [initialFacets, directProducts]);

  const catalogTotalCount = initialFacets
    ? initialFacets.catalogTotalCount
    : directProducts.length;

  // ── 3. ESTADO DE FILTROS SINCRONIZADO CON URL ───────────────────────
  const rawUrlTipo = initialSearchParams?.tipo || '';
  const initialTypes = useMemo(() => {
    if (lockedCategory) return [lockedCategory.dbTipo];
    return parseValidUrlTypes(rawUrlTipo);
  }, [lockedCategory, rawUrlTipo]);

  const rawUrlTemporada = initialSearchParams?.temporada || '';
  const initialTemporada = useMemo(() => {
    const valid = ['navidad', 'otono', 'amor_amistad', 'primavera'];
    if (valid.includes(rawUrlTemporada)) return rawUrlTemporada;
    return 'TODAS';
  }, [rawUrlTemporada]);

  const rawUrlAroma = initialSearchParams?.aroma || '';
  const initialAromas = useMemo(() => (rawUrlAroma ? [rawUrlAroma] : []), [rawUrlAroma]);

  const rawUrlMaterial = initialSearchParams?.material || '';
  const initialMaterials = useMemo(() => (rawUrlMaterial ? [rawUrlMaterial] : []), [rawUrlMaterial]);

  const [selectedTypes, setSelectedTypes] = useState<string[]>(initialTypes);
  const [selectedTemporada, setSelectedTemporada] = useState<string>(initialTemporada);
  const [selectedAromas, setSelectedAromas] = useState<string[]>(initialAromas);
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>(initialMaterials);
  const [priceRange, setPriceRange] = useState<[number, number]>([minPriceAbsolute, maxPriceAbsolute]);
  const [sortOrder, setSortOrder] = useState<
    'relevancia' | 'precio-asc' | 'precio-desc' | 'nombre-asc' | 'nombre-desc'
  >('relevancia');

  // Estado de paginación bajo demanda (alimentado por /api/catalogo)
  const [serverItems, setServerItems] = useState<Product[]>(directProducts);
  const [serverTotalCount, setServerTotalCount] = useState<number>(
    initialTotalCount ?? directProducts.length
  );
  const [serverPage, setServerPage] = useState<number>(1);
  const [serverHasMore, setServerHasMore] = useState<boolean>(Boolean(initialHasMore));
  const [isLoadingFilter, setIsLoadingFilter] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const isLoadingMoreRef = useRef<boolean>(false);

  const buildFilterKey = useCallback(
    (
      types: string[],
      temporada: string,
      aromas: string[],
      materials: string[],
      range: [number, number],
      sort: string,
      q: string
    ) =>
      JSON.stringify({
        types,
        temporada,
        aromas,
        materials,
        min: range[0] > minPriceAbsolute ? range[0] : null,
        max: range[1] < maxPriceAbsolute ? range[1] : null,
        sort,
        q: q.trim(),
      }),
    [minPriceAbsolute, maxPriceAbsolute]
  );

  const initialFilterKey = useMemo(
    () =>
      buildFilterKey(
        initialTypes,
        initialTemporada,
        initialAromas,
        initialMaterials,
        [minPriceAbsolute, maxPriceAbsolute],
        'relevancia',
        ''
      ),
    [
      buildFilterKey,
      initialTypes,
      initialTemporada,
      initialAromas,
      initialMaterials,
      minPriceAbsolute,
      maxPriceAbsolute,
    ]
  );

  const lastFetchedKeyRef = useRef<string>(initialFilterKey);
  const lastWrittenQueryRef = useRef<string | null>(null);

  const handleSyncFromSearchParams = useCallback(
    ({ tipo, temporada, aroma, material, q, queryString }: CatalogUrlParamsSnapshot) => {
      if (lastWrittenQueryRef.current !== null && queryString === lastWrittenQueryRef.current) {
        return;
      }
      lastWrittenQueryRef.current = queryString;

      const nextTypes = lockedCategory ? [lockedCategory.dbTipo] : parseValidUrlTypes(tipo);
      const validTemps = ['navidad', 'otono', 'amor_amistad', 'primavera'];
      const nextTemp = temporada && validTemps.includes(temporada) ? temporada : 'TODAS';
      const nextAromas = aroma ? [aroma] : [];
      const nextMaterials = material ? [material] : [];

      setSelectedTypes(nextTypes);
      setSelectedTemporada(nextTemp);
      if (q !== undefined) {
        setSearchQuery(q);
      }
      setSelectedAromas(nextAromas);
      setSelectedMaterials(nextMaterials);
      setPriceRange([minPriceAbsolute, maxPriceAbsolute]);
    },
    [lockedCategory, minPriceAbsolute, maxPriceAbsolute]
  );

  // Sincronización segura de props de URL durante el render (patrón oficial React sin cascada de useEffect)
  const urlSyncKey = `${lockedCategory?.dbTipo || ''}|${rawUrlTipo}|${rawUrlTemporada}|${rawUrlAroma}|${rawUrlMaterial}`;
  const [prevUrlSyncKey, setPrevUrlSyncKey] = useState(urlSyncKey);
  if (prevUrlSyncKey !== urlSyncKey) {
    setPrevUrlSyncKey(urlSyncKey);
    const nextTypes = lockedCategory ? [lockedCategory.dbTipo] : parseValidUrlTypes(rawUrlTipo);
    const validTemps = ['navidad', 'otono', 'amor_amistad', 'primavera'];
    const nextTemp =
      rawUrlTemporada && validTemps.includes(rawUrlTemporada) ? rawUrlTemporada : 'TODAS';
    const nextAromas = rawUrlAroma ? [rawUrlAroma] : [];
    const nextMaterials = rawUrlMaterial ? [rawUrlMaterial] : [];
    setSelectedTypes(nextTypes);
    setSelectedTemporada(nextTemp);
    setSelectedAromas(nextAromas);
    setSelectedMaterials(nextMaterials);
    setPriceRange([minPriceAbsolute, maxPriceAbsolute]);
    if (isServerPaginated) {
      setServerItems(directProducts);
      setServerTotalCount(initialTotalCount ?? directProducts.length);
      setServerPage(1);
      setServerHasMore(Boolean(initialHasMore));
      setVisibleCount(8);
    }
  }

  // Estado de apertura de acordeones
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    categoria: true,
    temporada: true,
    precio: true,
    aroma: true,
    material: false,
    orden: true,
  });

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  // Sincronizar estado local hacia la URL (usando rutas limpias de categoría cuando aplica)
  const syncUrl = useCallback(
    (types: string[], temporada: string, aromas: string[], mats: string[]) => {
      const params = new URLSearchParams();
      if (temporada && temporada !== 'TODAS') params.set('temporada', temporada);
      if (aromas.length > 0) params.set('aroma', aromas[0]);
      if (mats.length > 0) params.set('material', mats[0]);

      if (types.length === 1) {
        const cat = getCategoryByDbTipo(types[0]);
        const qs = params.toString();
        lastWrittenQueryRef.current = qs;
        router.replace(`/catalogo/${cat.slug}${qs ? `?${qs}` : ''}`, { scroll: false });
        return;
      }

      if (types.length > 1) params.set('tipo', types.join(','));
      const qs = params.toString();
      lastWrittenQueryRef.current = qs;
      router.replace(`/catalogo${qs ? `?${qs}` : ''}`, { scroll: false });
    },
    [router]
  );

  // Controladores de selección de filtros
  const handleToggleType = (typeId: string) => {
    const next = selectedTypes.includes(typeId)
      ? selectedTypes.filter((t) => t !== typeId)
      : [...selectedTypes, typeId];
    setSelectedTypes(next);
    syncUrl(next, selectedTemporada, selectedAromas, selectedMaterials);
  };

  const handleSelectTemporada = (tempId: string) => {
    setSelectedTemporada(tempId);
    syncUrl(selectedTypes, tempId, selectedAromas, selectedMaterials);
  };

  const handleToggleAroma = (aromaName: string) => {
    const next = selectedAromas.includes(aromaName)
      ? selectedAromas.filter((a) => a !== aromaName)
      : [...selectedAromas, aromaName];
    setSelectedAromas(next);
    syncUrl(selectedTypes, selectedTemporada, next, selectedMaterials);
  };

  const handleToggleMaterial = (matName: string) => {
    const next = selectedMaterials.includes(matName)
      ? selectedMaterials.filter((m) => m !== matName)
      : [...selectedMaterials, matName];
    setSelectedMaterials(next);
    syncUrl(selectedTypes, selectedTemporada, selectedAromas, next);
  };

  const clearAllFilters = () => {
    setSelectedTypes([]);
    setSelectedTemporada('TODAS');
    setSelectedAromas([]);
    setSelectedMaterials([]);
    setPriceRange([minPriceAbsolute, maxPriceAbsolute]);
    setSortOrder('relevancia');
    setSearchQuery('');
    syncUrl([], 'TODAS', [], []);
  };

  // Contador de filtros activos
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    count += selectedTypes.length;
    if (selectedTemporada !== 'TODAS') count += 1;
    count += selectedAromas.length;
    count += selectedMaterials.length;
    if (priceRange[0] > minPriceAbsolute || priceRange[1] < maxPriceAbsolute) count += 1;
    if (sortOrder !== 'relevancia') count += 1;
    if (searchQuery.trim() !== '') count += 1;
    return count;
  }, [
    selectedTypes,
    selectedTemporada,
    selectedAromas,
    selectedMaterials,
    priceRange,
    minPriceAbsolute,
    maxPriceAbsolute,
    sortOrder,
    searchQuery,
  ]);

  // ── 4. FILTRADO Y ORDENAMIENTO EN TIEMPO REAL / PAGINACIÓN API ───────
  const buildCatalogApiUrl = useCallback(
    (pageNum: number) => {
      const params = new URLSearchParams();
      if (selectedTypes.length > 0) params.set('tipo', selectedTypes.join(','));
      if (selectedTemporada && selectedTemporada !== 'TODAS') {
        params.set('temporada', selectedTemporada);
      }
      if (selectedAromas.length > 0) params.set('aroma', selectedAromas.join(','));
      if (selectedMaterials.length > 0) params.set('material', selectedMaterials.join(','));
      if (priceRange[0] > minPriceAbsolute) params.set('minPrice', String(priceRange[0]));
      if (priceRange[1] < maxPriceAbsolute) params.set('maxPrice', String(priceRange[1]));
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (sortOrder !== 'relevancia') params.set('sort', sortOrder);
      params.set('page', String(pageNum));
      params.set('limit', '24');
      return `/api/catalogo?${params.toString()}`;
    },
    [
      selectedTypes,
      selectedTemporada,
      selectedAromas,
      selectedMaterials,
      priceRange,
      minPriceAbsolute,
      maxPriceAbsolute,
      searchQuery,
      sortOrder,
    ]
  );

  const currentFilterKey = useMemo(
    () =>
      buildFilterKey(
        selectedTypes,
        selectedTemporada,
        selectedAromas,
        selectedMaterials,
        priceRange,
        sortOrder,
        searchQuery
      ),
    [
      buildFilterKey,
      selectedTypes,
      selectedTemporada,
      selectedAromas,
      selectedMaterials,
      priceRange,
      sortOrder,
      searchQuery,
    ]
  );

  // Actualizar ref cuando cambian props de navegación SSR
  useEffect(() => {
    lastFetchedKeyRef.current = initialFilterKey;
  }, [initialFilterKey]);

  // Solicitar página 1 al API cuando cambian filtros en modo paginado en servidor
  useEffect(() => {
    if (!isServerPaginated) return;
    if (currentFilterKey === lastFetchedKeyRef.current) return;

    const controller = new AbortController();
    const delayMs = searchQuery.trim() !== '' || priceRange[1] < maxPriceAbsolute ? 220 : 0;

    const timer = setTimeout(() => {
      setIsLoadingFilter(true);
      fetch(buildCatalogApiUrl(1), { signal: controller.signal })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json() as Promise<CatalogPageResult>;
        })
        .then((data) => {
          lastFetchedKeyRef.current = currentFilterKey;
          setServerItems(data.items);
          setServerTotalCount(data.totalCount);
          setServerPage(data.page);
          setServerHasMore(data.hasMore);
          setVisibleCount(Math.max(8, data.items.length));
        })
        .catch((err) => {
          if (err instanceof Error && err.name === 'AbortError') return;
          console.error('Error filtering catalog:', err);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsLoadingFilter(false);
          }
        });
    }, delayMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    isServerPaginated,
    currentFilterKey,
    buildCatalogApiUrl,
    searchQuery,
    priceRange,
    maxPriceAbsolute,
  ]);

  const fetchNextServerPage = useCallback(() => {
    if (!isServerPaginated || !serverHasMore || isLoadingMoreRef.current || isLoadingFilter) {
      return;
    }
    isLoadingMoreRef.current = true;
    setIsLoadingMore(true);

    const nextPage = serverPage + 1;
    fetch(buildCatalogApiUrl(nextPage))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<CatalogPageResult>;
      })
      .then((data) => {
        setServerItems((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const merged = [...prev];
          for (const item of data.items) {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              merged.push(item);
            }
          }
          return merged;
        });
        setServerTotalCount(data.totalCount);
        setServerPage(data.page);
        setServerHasMore(data.hasMore);
        setVisibleCount((prev) => prev + data.items.length);
      })
      .catch((err) => {
        console.error('Error loading more catalog items:', err);
      })
      .finally(() => {
        isLoadingMoreRef.current = false;
        setIsLoadingMore(false);
      });
  }, [isServerPaginated, serverHasMore, isLoadingFilter, serverPage, buildCatalogApiUrl]);

  const filteredAndSortedProducts = useMemo(() => {
    if (isServerPaginated) {
      return serverItems;
    }
    let result = directProducts.filter((p) => {
      // Búsqueda por texto (nombre, aroma, material)
      if (searchQuery.trim()) {
        const queryNorm = normalize(searchQuery);
        const searchable = normalize(`${p.nombre} ${p.aroma || ''} ${p.material || ''} ${p.descripcion || ''}`);
        if (!searchable.includes(queryNorm)) return false;
      }

      // Filtro por tipo/categoría múltiple
      if (selectedTypes.length > 0) {
        const matchesType = selectedTypes.some((t) => {
          const tipoLower = p.tipo?.toLowerCase();
          if (t === 'pebetero') return tipoLower === 'pebetero';
          if (t === 'waxmell') return tipoLower === 'waxmell';
          if (t === 'VELA_ENVASE') return p.tipo === 'VELA_ENVASE';
          if (t === 'VELA_ESCULPIDA') {
            return (
              p.tipo === 'VELA_ESCULPIDA' ||
              p.tipo === 'VELA' ||
              (!p.tipo && isCandleProduct(p) && !isSoapProduct(p))
            );
          }
          if (t === 'JABON') {
            return p.tipo === 'JABON' || isSoapProduct(p);
          }
          return false;
        });
        if (!matchesType) return false;
      }

      // Filtro por Temporada (Ortogonal)
      if (selectedTemporada !== 'TODAS') {
        if (p.temporada !== selectedTemporada) {
          return false;
        }
      }

      // Filtro por aromas múltiples
      if (selectedAromas.length > 0) {
        if (!p.aroma) return false;
        const normProdAroma = normalize(p.aroma);
        const matchesAroma = selectedAromas.some((a) => {
          const normTarget = normalize(a);
          return normProdAroma.includes(normTarget) || normTarget.includes(normProdAroma);
        });
        if (!matchesAroma) return false;
      }

      // Filtro por materiales múltiples
      if (selectedMaterials.length > 0) {
        if (!p.material) return false;
        const normProdMat = normalize(p.material);
        const matchesMat = selectedMaterials.some((m) => {
          const normTarget = normalize(m);
          return normProdMat.includes(normTarget) || normTarget.includes(normProdMat);
        });
        if (!matchesMat) return false;
      }

      // Filtro por rango de precio
      if (p.precio !== null && p.precio !== undefined) {
        if (p.precio < priceRange[0] || p.precio > priceRange[1]) {
          return false;
        }
      }

      return true;
    });

    // Ordenamiento
    if (sortOrder === 'precio-asc') {
      result = [...result].sort((a, b) => (a.precio || 0) - (b.precio || 0));
    } else if (sortOrder === 'precio-desc') {
      result = [...result].sort((a, b) => (b.precio || 0) - (a.precio || 0));
    } else if (sortOrder === 'nombre-asc') {
      result = [...result].sort((a, b) => a.nombre.localeCompare(b.nombre));
    } else if (sortOrder === 'nombre-desc') {
      result = [...result].sort((a, b) => b.nombre.localeCompare(a.nombre));
    }

    return result;
  }, [
    isServerPaginated,
    serverItems,
    directProducts,
    searchQuery,
    selectedTypes,
    selectedTemporada,
    selectedAromas,
    selectedMaterials,
    priceRange,
    sortOrder,
  ]);

  const displayedTotalCount = isServerPaginated
    ? serverTotalCount
    : filteredAndSortedProducts.length;

  // Telemetría GA4: view_item_list deduplicado por filtro/categoría
  const lastTrackedListRef = useRef<string>('');
  useEffect(() => {
    if (filteredAndSortedProducts.length === 0) return;
    const listName = lockedCategory
      ? `category_${lockedCategory.slug}`
      : selectedTypes.length > 0
      ? `catalog_${selectedTypes.join('_').toLowerCase()}`
      : 'catalog_all';
    const key = `${listName}|${selectedTemporada}|${displayedTotalCount}`;
    if (lastTrackedListRef.current === key) return;
    lastTrackedListRef.current = key;
    trackViewItemList(
      listName,
      filteredAndSortedProducts.slice(0, 16).map((p) => ({
        id: p.id,
        name: formatProductTitle(p.nombre),
        category: getCategoryByDbTipo(p.tipo).label,
        price: p.precio ?? 0,
      }))
    );
  }, [lockedCategory, selectedTypes, selectedTemporada, displayedTotalCount, filteredAndSortedProducts]);

  // Telemetría GA4: búsqueda con debounce (800ms)
  useEffect(() => {
    const term = searchQuery.trim();
    if (term.length < 2) return;
    const timer = setTimeout(() => {
      trackSearch(term, displayedTotalCount);
    }, 800);
    return () => clearTimeout(timer);
  }, [searchQuery, displayedTotalCount]);

  // Debounce live-region count announcements by 300ms to avoid speech flooding during fast typing
  const [announcedTotalCount, setAnnouncedTotalCount] = useState<number>(displayedTotalCount);
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnnouncedTotalCount(displayedTotalCount);
    }, 300);
    return () => clearTimeout(timer);
  }, [displayedTotalCount]);

  const desktopSearchId = useId();
  const mobileSearchId = useId();
  const hasMoreToShow =
    visibleCount < filteredAndSortedProducts.length ||
    (isServerPaginated && serverHasMore);

  // Carga progresiva de tarjetas solo después de interacción para mantener DOM liviano y CLS 0 en carga inicial
  useEffect(() => {
    if (hasInteracted || !hasMoreToShow) return;

    const onFirstInteraction = () => {
      setHasInteracted(true);
      setVisibleCount((prev) => Math.min(prev + 24, filteredAndSortedProducts.length));
    };

    const events: (keyof WindowEventMap)[] = ['scroll', 'wheel', 'touchmove', 'pointerdown', 'keydown'];
    events.forEach((ev) => window.addEventListener(ev, onFirstInteraction, { once: true, passive: true }));

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, onFirstInteraction));
    };
  }, [hasInteracted, hasMoreToShow, filteredAndSortedProducts.length]);

  useEffect(() => {
    if (!hasInteracted) return;
    const sentinel = loadMoreRef.current;
    if (!sentinel || !hasMoreToShow) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          if (visibleCount < filteredAndSortedProducts.length) {
            setVisibleCount((prev) => Math.min(prev + 24, filteredAndSortedProducts.length));
          } else if (isServerPaginated && serverHasMore) {
            fetchNextServerPage();
          }
        }
      },
      { rootMargin: '150px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    hasInteracted,
    hasMoreToShow,
    visibleCount,
    filteredAndSortedProducts.length,
    isServerPaginated,
    serverHasMore,
    fetchNextServerPage,
  ]);

  // ── 5. COMPONENTE DE CONTENIDO DE FILTROS (REUTILIZABLE DESKTOP Y MÓVIL) ──
  const renderFilterContent = (searchInputId: string, scope: 'desktop' | 'mobile') => (
    <div className="space-y-6 text-stone-800">
      {/* Cabecera del Panel */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-200/80">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-brand-gold" aria-hidden="true" />
          <span className="font-serif font-medium text-stone-900 text-base">Filtros</span>
        </div>
        {activeFiltersCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs text-amber-900 hover:text-amber-700 font-medium underline cursor-pointer transition"
          >
            Limpiar ({activeFiltersCount})
          </button>
        )}
      </div>

      {/* Buscador Rápido */}
      <div className="relative">
        <label htmlFor={searchInputId} className="sr-only">
          Buscar vela o jabón en el catálogo
        </label>
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
        <input
          id={searchInputId}
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar vela o jabón..."
          className="w-full pl-9 pr-8 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#2E4A3B]/20 focus:border-[#2E4A3B] transition"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Limpiar búsqueda"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* ACORDEÓN 1: CATEGORÍA / TIPO DE PRODUCTO */}
      <DisclosureSection
        title="Categoría"
        open={openSections.categoria}
        onToggle={() => toggleSection('categoria')}
        badge={
          selectedTypes.length > 0 ? (
            <span className="w-2 h-2 rounded-full bg-brand-gold" aria-hidden="true" />
          ) : undefined
        }
        panelClassName="mt-3 space-y-2.5 pt-1"
      >
        {CATEGORY_DEFINITIONS.map((cat) => {
          const isChecked = selectedTypes.includes(cat.id);
          const count = categoryCounts[cat.id] || 0;
          return (
            <label
              key={cat.id}
              className="flex items-center justify-between gap-2.5 text-xs text-stone-700 hover:text-stone-950 cursor-pointer group"
            >
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleToggleType(cat.id)}
                  className="w-4 h-4 rounded border-stone-300 text-amber-600 focus:ring-amber-500/30 cursor-pointer accent-brand-gold"
                />
                <span className={isChecked ? 'font-semibold text-stone-900' : ''}>
                  {cat.label}
                </span>
              </div>
              <span className="text-[11px] font-mono text-stone-600 group-hover:text-stone-800 transition">
                ({count})
              </span>
            </label>
          );
        })}
      </DisclosureSection>

      {/* SECCIÓN: TEMPORADA */}
      <DisclosureSection
        title="Temporada"
        open={openSections.temporada}
        onToggle={() => toggleSection('temporada')}
        badge={
          selectedTemporada !== 'TODAS' ? (
            <span className="w-2 h-2 rounded-full bg-brand-gold" aria-hidden="true" />
          ) : undefined
        }
        panelClassName="mt-3 space-y-1.5 pt-1"
      >
        {[
          { id: 'TODAS', label: 'Todas las Temporadas' },
          { id: 'navidad', label: 'Navideña' },
          { id: 'otono', label: 'Otoño' },
          { id: 'amor_amistad', label: 'Amor & Amistad' },
          { id: 'primavera', label: 'Primavera' },
        ]
          .filter((temp) => temp.id === 'TODAS' || (temporadaCounts[temp.id as keyof typeof temporadaCounts] || 0) > 0)
          .map((temp) => {
          const isSelected = selectedTemporada === temp.id;
          const count = temporadaCounts[temp.id as keyof typeof temporadaCounts] || 0;
          return (
            <button
              key={temp.id}
              type="button"
              onClick={() => handleSelectTemporada(temp.id)}
              aria-pressed={isSelected}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${isSelected
                  ? 'bg-[#F4EFE6] text-[#2C2A29] font-semibold border border-[#B88A32]/50'
                  : 'text-stone-600 hover:bg-stone-50 border border-transparent'
                }`}
            >
              <span className="truncate">{temp.label}</span>
              <span
                className={`text-[11px] px-1.5 py-0.5 rounded-full price-tabular ${isSelected ? 'bg-[#2E4A3B] text-white font-medium' : 'bg-stone-100 text-stone-600'
                  }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </DisclosureSection>

      {/* ACORDEÓN 2: RANGO DE PRECIO */}
      <DisclosureSection
        title="Rango de Precio"
        open={openSections.precio}
        onToggle={() => toggleSection('precio')}
        badge={
          priceRange[0] > minPriceAbsolute || priceRange[1] < maxPriceAbsolute ? (
            <span className="w-2 h-2 rounded-full bg-brand-gold" aria-hidden="true" />
          ) : undefined
        }
        panelClassName="mt-3 space-y-3 pt-1"
      >
        <div className="flex items-center justify-between text-xs text-stone-600 font-mono">
          <span className="px-2 py-1 bg-stone-100 rounded border border-stone-200">
            ${priceRange[0].toLocaleString('es-CO')}
          </span>
          <span className="text-stone-600">—</span>
          <span className="px-2 py-1 bg-stone-100 rounded border border-stone-200">
            ${priceRange[1].toLocaleString('es-CO')}
          </span>
        </div>

        <input
          type="range"
          min={minPriceAbsolute}
          max={maxPriceAbsolute}
          step={1000}
          value={priceRange[1]}
          onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
          className="w-full h-1.5 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-[#2E4A3B]"
          aria-label="Precio máximo"
        />

        <div className="flex justify-between text-[10px] text-stone-600">
          <span>Mín: ${minPriceAbsolute.toLocaleString('es-CO')}</span>
          <span>Máx: ${maxPriceAbsolute.toLocaleString('es-CO')}</span>
        </div>

        {(priceRange[0] > minPriceAbsolute || priceRange[1] < maxPriceAbsolute) && (
          <button
            type="button"
            onClick={() => setPriceRange([minPriceAbsolute, maxPriceAbsolute])}
            className="text-[11px] text-amber-800 hover:text-amber-900 underline cursor-pointer pt-1 block"
          >
            Limpiar rango de precio
          </button>
        )}
      </DisclosureSection>

      {/* ACORDEÓN 3: AROMA (Agrupado en 4 familias olfativas) */}
      {aromaList.length > 0 && (
        <DisclosureSection
          title="Aroma"
          open={openSections.aroma}
          onToggle={() => toggleSection('aroma')}
          badge={
            selectedAromas.length > 0 ? (
              <span className="text-[11px] bg-[#2E4A3B] text-white font-semibold px-1.5 py-0.5 rounded-full">
                {selectedAromas.length}
              </span>
            ) : undefined
          }
          panelClassName="mt-3 space-y-3 max-h-64 overflow-y-auto pr-1 pt-1"
        >
          {GROUPED_AROMAS.map(({ family, items }) => {
            const familyItemsWithCount = items
              .map((name) => {
                const match = aromaList.find((a) => normalize(a.name) === normalize(name));
                return match ? { name: match.name, count: match.count } : null;
              })
              .filter((x): x is { name: string; count: number } => Boolean(x && x.count > 0));
            if (familyItemsWithCount.length === 0) return null;
            return (
              <div key={family.id} className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#855E16]">
                  {family.label}
                </p>
                {familyItemsWithCount.map(({ name, count }) => {
                  const isChecked = selectedAromas.includes(name);
                  return (
                    <label
                      key={name}
                      className="flex items-center justify-between gap-2 text-xs text-stone-700 hover:text-[#2C2A29] cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleAroma(name)}
                          className="w-4 h-4 rounded border-stone-300 cursor-pointer accent-[#2E4A3B] shrink-0"
                        />
                        <span className={`truncate ${isChecked ? 'font-semibold text-[#2C2A29]' : ''}`}>
                          {formatAromaLabel(name)}
                        </span>
                      </div>
                      <span className="text-[11px] text-stone-500 price-tabular shrink-0">
                        ({count})
                      </span>
                    </label>
                  );
                })}
              </div>
            );
          })}
        </DisclosureSection>
      )}

      {/* ACORDEÓN 4: MATERIAL (Solo mostrar si hay más de 1 material real con productos) */}
      {materialList.length > 1 && (
        <DisclosureSection
          title="Material"
          open={openSections.material}
          onToggle={() => toggleSection('material')}
          badge={
            selectedMaterials.length > 0 ? (
              <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-1.5 py-0.2 rounded-full">
                {selectedMaterials.length}
              </span>
            ) : undefined
          }
          panelClassName="mt-3 space-y-2 max-h-48 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-stone-200 pt-1"
        >
          {materialList.map(({ name, count }) => {
            const isChecked = selectedMaterials.includes(name);
            return (
              <label
                key={name}
                className="flex items-center justify-between gap-2.5 text-xs text-stone-700 hover:text-stone-950 cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleToggleMaterial(name)}
                    className="w-4 h-4 rounded border-stone-300 text-amber-600 focus:ring-amber-500/30 cursor-pointer accent-brand-gold shrink-0"
                  />
                  <span className={`truncate ${isChecked ? 'font-semibold text-stone-900' : ''}`}>
                    {formatAromaLabel(name)}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-stone-600 group-hover:text-stone-800 shrink-0">
                  ({count})
                </span>
              </label>
            );
          })}
        </DisclosureSection>
      )}

      {/* ACORDEÓN 5: RELEVANCIA / ORDEN */}
      <DisclosureSection
        title="Ordenar Por"
        open={openSections.orden}
        onToggle={() => toggleSection('orden')}
        badge={
          sortOrder !== 'relevancia' ? (
            <span className="w-2 h-2 rounded-full bg-brand-gold" aria-hidden="true" />
          ) : undefined
        }
        className="pb-2"
        panelClassName="mt-3 space-y-2 pt-1"
      >
        {[
          { id: 'relevancia', label: 'Relevancia (predeterminado)' },
          { id: 'precio-asc', label: 'Precio: Menor a Mayor' },
          { id: 'precio-desc', label: 'Precio: Mayor a Menor' },
          { id: 'nombre-asc', label: 'Nombre: A - Z' },
          { id: 'nombre-desc', label: 'Nombre: Z - A' },
        ].map((opt) => (
          <label
            key={opt.id}
            className="flex items-center gap-2.5 text-xs text-stone-700 hover:text-stone-950 cursor-pointer"
          >
            <input
              type="radio"
              name={`${scope}-sortOrder`}
              checked={sortOrder === opt.id}
              onChange={() =>
                setSortOrder(
                  opt.id as 'relevancia' | 'precio-asc' | 'precio-desc' | 'nombre-asc' | 'nombre-desc'
                )
              }
              className="w-4 h-4 text-amber-600 border-stone-300 focus:ring-amber-500/30 accent-brand-gold cursor-pointer"
            />
            <span className={sortOrder === opt.id ? 'font-semibold text-stone-900' : ''}>
              {opt.label}
            </span>
          </label>
        ))}
      </DisclosureSection>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-brand-cream">
      <Suspense fallback={null}>
        <CatalogSearchParamsSync onSyncParams={handleSyncFromSearchParams} />
      </Suspense>
      <Header />

      {/* ── CONTENEDOR PRINCIPAL: TOOLBAR + SIDEBAR + PRODUCTOS ─────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-5 flex-1 w-full">
        <main id="main-content" tabIndex={-1} className="space-y-3.5 sm:space-y-4">
        {/* Encabezado editorial compacto del catálogo */}
        <div className="mb-2 pb-2 sm:mb-3 sm:pb-3 border-b border-stone-200/70 space-y-1.5">
          {lockedCategory && (
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] sm:text-xs text-stone-500 font-sans pb-0.5">
              <Link href="/" className="hover:text-[#855E16] transition">Inicio</Link>
              <span>/</span>
              <Link href="/catalogo" className="hover:text-[#855E16] transition">Catálogo</Link>
              <span>/</span>
              <span className="text-[#4A3210] font-medium">{lockedCategory.label}</span>
            </nav>
          )}
          <h1 className="text-xl sm:text-3xl font-serif text-[#2C2A29] leading-tight">
            {lockedCategory ? (
              lockedCategory.h1
            ) : (
              'Catálogo de Velas Artesanales'
            )}
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 leading-snug max-w-2xl line-clamp-1 sm:line-clamp-none">
            {lockedCategory
              ? lockedCategory.intro
              : 'Velas aromáticas en envase, velas esculpidas, wax melts, pebeteros y jabones hechos a mano en Bogotá.'}
          </p>
        </div>

        {/* Barra superior limpia: Contador General y Botón de Filtros Móvil */}
        <div className="flex items-center justify-between pb-2.5 border-b border-stone-200/60 gap-4">
          <div className="flex items-center gap-3">
            <span className="text-xs sm:text-sm text-stone-600">
              Mostrando <strong className="font-semibold text-[#2C2A29] price-tabular">{displayedTotalCount}</strong> de {catalogTotalCount} piezas
            </span>
            <LiveRegion politeness="polite" role="status">
              <span className="sr-only">
                Mostrando {announcedTotalCount} de {catalogTotalCount} piezas
              </span>
            </LiveRegion>
          </div>

          {/* Botón trigger para Drawer en Móvil (< lg) */}
          <button
            type="button"
            onClick={() => setIsMobileFilterOpen(true)}
            className="lg:hidden rounded-full bg-[#2C2A29] text-white px-4 py-2 text-xs font-semibold inline-flex items-center gap-2 hover:bg-stone-800 transition cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#F3D9A4]" />
            <span>Filtros</span>
            {activeFiltersCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#F3D9A4] text-[#2C2A29] text-[10px] font-bold flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </button>
        </div>

        {/* Layout en 2 Columnas (Sidebar 260px + Grilla) */}
        <div className="lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-7 xl:gap-8 items-start">
          {/* ── SIDEBAR DESKTOP FIJO (STICKY) ───────────────────────────── */}
          <aside className="hidden lg:block sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-3 bg-white/80 backdrop-blur-xs p-5 rounded-xl border border-stone-200/80 [scrollbar-width:thin]">
            {renderFilterContent(desktopSearchId, 'desktop')}
          </aside>

          {/* ── GRILLA PRINCIPAL DE PRODUCTOS ───── */}
          <section className="space-y-6">
            <h2 className="sr-only">Productos del Catálogo</h2>
            {/* Chips de Filtros Activos para remoción rápida */}
            {activeFiltersCount > 0 && (
              <div className="flex flex-wrap items-center gap-2 bg-stone-100/70 p-3 rounded-xl border border-stone-200/60">
                <span className="text-xs text-stone-500 font-medium mr-1">Filtros aplicados:</span>

                {/* Chips de Categoría */}
                {selectedTypes.map((t) => {
                  const label = CATEGORY_DEFINITIONS.find((c) => c.id === t)?.label || t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleToggleType(t)}
                      aria-label={`Quitar filtro de categoría: ${label}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-stone-300/80 rounded-full text-xs text-stone-800 hover:border-red-300 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 transition cursor-pointer"
                    >
                      <span>{label}</span>
                      <X className="w-3 h-3 text-stone-400 hover:text-red-600" aria-hidden="true" />
                    </button>
                  );
                })}

                {/* Chip de Temporada */}
                {selectedTemporada !== 'TODAS' && (() => {
                  const temporadaText =
                    selectedTemporada === 'navidad'
                      ? 'Navideña'
                      : selectedTemporada === 'otono'
                        ? 'Otoño'
                        : selectedTemporada === 'amor_amistad'
                          ? 'Amor & Amistad'
                          : selectedTemporada === 'primavera'
                            ? 'Primavera'
                            : selectedTemporada;
                  const temporadaDisplay =
                    selectedTemporada === 'navidad'
                      ? 'Navideña 🎄'
                      : selectedTemporada === 'otono'
                        ? 'Otoño 🍂'
                        : selectedTemporada === 'amor_amistad'
                          ? 'Amor & Amistad 💖'
                          : selectedTemporada === 'primavera'
                            ? 'Primavera 🌸'
                            : selectedTemporada;
                  return (
                    <button
                      type="button"
                      onClick={() => handleSelectTemporada('TODAS')}
                      aria-label={`Quitar filtro de temporada: ${temporadaText}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-stone-300/80 rounded-full text-xs text-stone-800 hover:border-red-300 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 transition cursor-pointer"
                    >
                      <span>Temporada: {temporadaDisplay}</span>
                      <X className="w-3 h-3 text-stone-400 hover:text-red-600" aria-hidden="true" />
                    </button>
                  );
                })()}

                {/* Chips de Aroma */}
                {selectedAromas.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => handleToggleAroma(a)}
                    aria-label={`Quitar filtro de aroma: ${formatAromaLabel(a)}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-stone-300/80 rounded-full text-xs text-stone-800 hover:border-red-300 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 transition cursor-pointer"
                  >
                    <span>Aroma: {formatAromaLabel(a)}</span>
                    <X className="w-3 h-3 text-stone-400 hover:text-red-600" aria-hidden="true" />
                  </button>
                ))}

                {/* Chips de Material */}
                {selectedMaterials.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleToggleMaterial(m)}
                    aria-label={`Quitar filtro de material: ${m}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-stone-300/80 rounded-full text-xs text-stone-800 hover:border-red-300 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 transition cursor-pointer"
                  >
                    <span>Material: {m}</span>
                    <X className="w-3 h-3 text-stone-400 hover:text-red-600" aria-hidden="true" />
                  </button>
                ))}

                {/* Chip de Rango de Precio */}
                {(priceRange[0] > minPriceAbsolute || priceRange[1] < maxPriceAbsolute) && (
                  <button
                    type="button"
                    onClick={() => setPriceRange([minPriceAbsolute, maxPriceAbsolute])}
                    aria-label={`Quitar filtro de precio: $${priceRange[0].toLocaleString('es-CO')} a $${priceRange[1].toLocaleString('es-CO')}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-stone-300/80 rounded-full text-xs text-stone-800 hover:border-red-300 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 transition cursor-pointer"
                  >
                    <span>
                      ${priceRange[0].toLocaleString('es-CO')} - ${priceRange[1].toLocaleString('es-CO')}
                    </span>
                    <X className="w-3 h-3 text-stone-400 hover:text-red-600" aria-hidden="true" />
                  </button>
                )}

                {/* Chip de Búsqueda */}
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={`Quitar filtro de búsqueda: ${searchQuery}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-stone-300/80 rounded-full text-xs text-stone-800 hover:border-red-300 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 transition cursor-pointer"
                  >
                    <span>Búsqueda: &ldquo;{searchQuery}&rdquo;</span>
                    <X className="w-3 h-3 text-stone-400 hover:text-red-600" aria-hidden="true" />
                  </button>
                )}

                {/* Botón Restablecer Todo */}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs text-amber-900 hover:text-amber-700 font-semibold underline ml-auto pl-2 transition cursor-pointer"
                >
                  Limpiar todo
                </button>
              </div>
            )}

            {/* Franja discreta de asistencia comercial por WhatsApp */}
            <div className="mb-5 rounded-xl bg-[#F4EFE6]/85 border border-[#B88A32]/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-[#2C2A29]">
              <span>
                ¿Buscas un regalo o combinar varios aromas? Te asesoramos al instante desde Bogotá.
              </span>
              <a
                href="https://wa.me/573175752029?text=Hola%20Sandra,%20estoy%20viendo%20el%20cat%C3%A1logo%20y%20me%20gustar%C3%ADa%20asesor%C3%ADa%20para%20elegir%20mis%20velas."
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackWhatsAppClick('catalog_helper_bar')}
                className="inline-flex items-center gap-1.5 font-semibold text-[#5C4018] hover:text-[#2E4A3B] underline underline-offset-4 shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-[#855E16] shrink-0" aria-hidden="true" />
                <span>Escribir por WhatsApp</span>
              </a>
            </div>

            {/* Listado de Productos o Estado Vacío */}
            {filteredAndSortedProducts.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-xl border border-stone-200/80 p-8">
                <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 flex items-center justify-center mx-auto mb-4">
                  <SlidersHorizontal className="w-6 h-6" />
                </div>
                <h3 className="text-stone-900 font-serif text-lg sm:text-xl font-medium mb-2">
                  No encontramos productos con los filtros seleccionados
                </h3>
                <p className="text-stone-500 text-xs sm:text-sm max-w-md mx-auto mb-6 font-light">
                  Prueba ajustando el rango de precio, deseleccionando categorías o restableciendo todos los filtros para explorar la colección completa.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="rounded-full btn-cta-purchase px-6 py-2.5 text-sm font-semibold cursor-pointer inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-amber-800" />
                  <span>Restablecer todos los filtros</span>
                </button>
              </div>
            ) : (
              <>
                {/* Cuadrícula de 4 Columnas en Desktop (`lg:grid-cols-4` o `lg:grid-cols-3 xl:grid-cols-4`) y 2 en Móvil (`grid-cols-2`) */}
                <div
                  className={`grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4 lg:gap-5 transition-opacity duration-150 ${isLoadingFilter ? 'opacity-60' : 'opacity-100'}`}
                >
                  {filteredAndSortedProducts.slice(0, visibleCount).map((product, index) => (
                    <CatalogProductCard
                      key={product.id}
                      product={product}
                      priority={index < 2}
                    />
                  ))}
                </div>
                {hasMoreToShow && (
                  <div ref={loadMoreRef} className="h-10 w-full flex items-center justify-center" aria-hidden={!isLoadingMore}>
                    {isLoadingMore && (
                      <span className="text-xs text-stone-500 font-light">Cargando más piezas…</span>
                    )}
                  </div>
                )}
              </>
            )}

            {lockedCategory && lockedCategory.faqs.length > 0 && (
              <section className="mt-10 pt-8 border-t border-stone-200/70">
                <h2 className="font-serif text-xl sm:text-2xl text-[#4A3210] mb-4">
                  Preguntas Frecuentes sobre {lockedCategory.label}
                </h2>
                <div className="space-y-3">
                  {lockedCategory.faqs.map((faq) => (
                    <details
                      key={faq.pregunta}
                      className="group bg-white rounded-xl border border-stone-200/80 p-4 open:border-[#B88A32]/50 transition-colors"
                    >
                      <summary className="font-serif text-sm sm:text-base text-[#4A3210] cursor-pointer list-none flex items-center justify-between gap-3">
                        <span>{faq.pregunta}</span>
                        <ChevronDown className="w-4 h-4 text-[#855E16] shrink-0 transition-transform group-open:rotate-180" />
                      </summary>
                      <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed mt-2.5 pt-2.5 border-t border-stone-100">
                        {faq.respuesta}
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            )}
          </section>
        </div>
        </main>
      </div>

      {/* ── 6. DRAWER LATERAL / SLIDE-OVER EN MÓVIL (< lg) ──────────────── */}
      <AccessibleOverlay
        open={isMobileFilterOpen}
        onOpenChange={setIsMobileFilterOpen}
        variant="drawer-left"
        title="Filtros"
        responsiveClassName="lg:hidden"
        overlayClassName="bg-stone-950/60 backdrop-blur-xs transition-opacity duration-300"
        contentClassName="w-full max-w-xs sm:max-w-sm bg-white shadow-2xl flex flex-col animate-in slide-in-from-left duration-300"
      >
        {/* Cabecera del Drawer */}
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50/80">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-brand-gold" />
            <span className="font-serif font-medium text-stone-900 text-base">Filtros</span>
            {activeFiltersCount > 0 && (
              <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {activeFiltersCount}
              </span>
            )}
          </div>
          <AccessibleOverlayClose asChild>
            <button
              type="button"
              className="p-1.5 text-stone-500 hover:text-stone-900 rounded-full hover:bg-stone-200/60 transition cursor-pointer"
              aria-label="Cerrar filtros"
            >
              <X className="w-5 h-5" />
            </button>
          </AccessibleOverlayClose>
        </div>

        {/* Contenido scrolleable con acordeones */}
        <div className="flex-1 overflow-y-auto p-5 scrollbar-thin">
          {renderFilterContent(mobileSearchId, 'mobile')}
        </div>

        {/* Barra Inferior Fija de Acción */}
        <div className="p-4 border-t border-stone-200 bg-stone-50 flex items-center gap-3">
          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-4 py-3 rounded-full border border-stone-300 text-stone-700 text-xs font-semibold uppercase tracking-wider hover:bg-stone-100 transition active:scale-98"
            >
              Limpiar
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsMobileFilterOpen(false)}
            className="flex-1 py-3 px-6 rounded-full bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold uppercase tracking-wider transition active:scale-98 text-center shadow-md cursor-pointer"
          >
            Ver {displayedTotalCount} productos
          </button>
        </div>
      </AccessibleOverlay>

      <Footer />
    </div>
  );
}
