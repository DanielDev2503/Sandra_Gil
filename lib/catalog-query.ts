import type { Prisma, TipoProducto } from '@prisma/client';
import { prisma } from './db';

export const CATALOG_PAGE_SIZE = 24;
export const CATALOG_MAX_PAGE_SIZE = 48;

export const BAJO_PEDIDO_SLUGS = [
  'bicicleta-vintage-con-flores',
  'bouquet-botanico-esculpido',
  'cofre-botanico-esculpido',
  'leon-esculpido-melao',
] as const;

export const VALID_TEMPORADAS = [
  'navidad',
  'otono',
  'amor_amistad',
  'primavera',
] as const;

export type CatalogSortOrder =
  | 'relevancia'
  | 'precio-asc'
  | 'precio-desc'
  | 'nombre-asc'
  | 'nombre-desc';

export interface CatalogProduct {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  tipo: string | null;
  aroma: string | null;
  material: string | null;
  precio: number | null;
  esBajoPedido: boolean;
  stock: number;
  url_imagen: string | null;
  activo: boolean;
  temporada: string | null;
}

export interface CatalogFacetOption {
  name: string;
  count: number;
}

export interface CatalogFacets {
  categoryCounts: {
    VELA_ENVASE: number;
    VELA_ESCULPIDA: number;
    JABON: number;
    pebetero: number;
    waxmell: number;
  };
  temporadaCounts: {
    TODAS: number;
    navidad: number;
    otono: number;
    amor_amistad: number;
    primavera: number;
  };
  aromaList: CatalogFacetOption[];
  materialList: CatalogFacetOption[];
  minPriceAbsolute: number;
  maxPriceAbsolute: number;
  catalogTotalCount: number;
}

export interface CatalogQueryParams {
  tipos?: string[];
  temporada?: string;
  aromas?: string[];
  materials?: string[];
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  sort?: CatalogSortOrder;
  page?: number;
  limit?: number;
}

export interface CatalogPageResult {
  items: CatalogProduct[];
  totalCount: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export const normalizeText = (str?: string | null): string =>
  str
    ? str
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
    : '';

export function isBajoPedidoItem(product: {
  esBajoPedido?: boolean | null;
  slug?: string | null;
}): boolean {
  if (product.esBajoPedido) return true;
  if (!product.slug) return false;
  return (BAJO_PEDIDO_SLUGS as readonly string[]).includes(
    product.slug.toLowerCase().trim()
  );
}

export function isSoapProduct(product: {
  tipo?: string | null;
  nombre?: string | null;
  material?: string | null;
  descripcion?: string | null;
}): boolean {
  if (product.tipo) {
    const normTipo = normalizeText(product.tipo);
    if (normTipo.includes('jabon') || normTipo.includes('soap')) return true;
    if (
      normTipo.includes('vela') ||
      normTipo.includes('candle') ||
      normTipo === 'pebetero' ||
      normTipo === 'waxmell'
    ) {
      return false;
    }
  }
  const text = normalizeText(
    `${product.nombre || ''} ${product.material || ''} ${product.descripcion || ''}`
  );
  return text.includes('jabon') || text.includes('soap');
}

export function isCandleProduct(product: {
  tipo?: string | null;
  nombre?: string | null;
  material?: string | null;
  descripcion?: string | null;
}): boolean {
  if (product.tipo) {
    const normTipo = normalizeText(product.tipo);
    if (normTipo.includes('vela') || normTipo.includes('candle')) return true;
    if (
      normTipo.includes('jabon') ||
      normTipo.includes('soap') ||
      normTipo === 'pebetero' ||
      normTipo === 'waxmell'
    ) {
      return false;
    }
  }
  const text = normalizeText(
    `${product.nombre || ''} ${product.material || ''} ${product.descripcion || ''}`
  );
  if (text.includes('vela') || text.includes('candle')) return true;
  return !isSoapProduct(product);
}

const VALID_TYPE_IDS = [
  'VELA_ENVASE',
  'VELA_ESCULPIDA',
  'JABON',
  'pebetero',
  'waxmell',
] as const;

const TYPE_ALIASES: Record<string, string> = {
  'velas-en-envase': 'VELA_ENVASE',
  'velas-esculpidas': 'VELA_ESCULPIDA',
  'jabones-artesanales': 'JABON',
  pebeteros: 'pebetero',
  'wax-melts': 'waxmell',
  waxmelt: 'waxmell',
  wax_melt: 'waxmell',
  vela: 'VELA_ESCULPIDA',
};

export function parseValidCatalogTypes(raw: string | string[] | undefined | null): string[] {
  if (!raw) return [];
  const rawList = Array.isArray(raw) ? raw : raw.split(',');
  const result: string[] = [];
  for (const entry of rawList) {
    const trimmed = entry.trim().toLowerCase();
    if (!trimmed) continue;
    const mapped =
      TYPE_ALIASES[trimmed] ??
      VALID_TYPE_IDS.find((id) => id.toLowerCase() === trimmed) ??
      '';
    if (mapped && !result.includes(mapped)) {
      result.push(mapped);
    }
  }
  return result;
}

export function parseSortOrder(raw: string | null | undefined): CatalogSortOrder {
  if (
    raw === 'precio-asc' ||
    raw === 'precio-desc' ||
    raw === 'nombre-asc' ||
    raw === 'nombre-desc'
  ) {
    return raw;
  }
  return 'relevancia';
}

export function expandTiposForPrisma(tipos: string[]): TipoProducto[] {
  const expanded = new Set<TipoProducto>();
  for (const t of tipos) {
    if (t === 'VELA_ESCULPIDA') {
      expanded.add('VELA_ESCULPIDA');
      expanded.add('VELA');
    } else if (
      t === 'VELA_ENVASE' ||
      t === 'JABON' ||
      t === 'pebetero' ||
      t === 'waxmell'
    ) {
      expanded.add(t);
    }
  }
  return Array.from(expanded);
}

export function buildBaseCatalogWhere(): Prisma.ProductoWhereInput {
  return {
    activo: true,
    esBajoPedido: false,
    NOT: {
      slug: {
        in: [...BAJO_PEDIDO_SLUGS],
        mode: 'insensitive',
      },
    },
  };
}

export function matchesCatalogFilters(
  p: {
    esBajoPedido?: boolean | null;
    slug?: string | null;
    nombre: string;
    descripcion?: string | null;
    tipo?: string | null;
    aroma?: string | null;
    material?: string | null;
    precio?: number | null;
    temporada?: string | null;
  },
  params: Pick<
    CatalogQueryParams,
    'tipos' | 'temporada' | 'aromas' | 'materials' | 'minPrice' | 'maxPrice' | 'q'
  >
): boolean {
  if (isBajoPedidoItem(p)) return false;

  if (params.q && params.q.trim()) {
    const queryNorm = normalizeText(params.q);
    const searchable = normalizeText(
      `${p.nombre} ${p.aroma || ''} ${p.material || ''} ${p.descripcion || ''}`
    );
    if (!searchable.includes(queryNorm)) return false;
  }

  if (params.tipos && params.tipos.length > 0) {
    const matchesType = params.tipos.some((t) => {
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

  if (params.temporada && params.temporada !== 'TODAS') {
    if (p.temporada !== params.temporada) return false;
  }

  if (params.aromas && params.aromas.length > 0) {
    if (!p.aroma) return false;
    const normProdAroma = normalizeText(p.aroma);
    const matchesAroma = params.aromas.some((a) => {
      const normTarget = normalizeText(a);
      return (
        normProdAroma.includes(normTarget) || normTarget.includes(normProdAroma)
      );
    });
    if (!matchesAroma) return false;
  }

  if (params.materials && params.materials.length > 0) {
    if (!p.material) return false;
    const normProdMat = normalizeText(p.material);
    const matchesMat = params.materials.some((m) => {
      const normTarget = normalizeText(m);
      return (
        normProdMat.includes(normTarget) || normTarget.includes(normProdMat)
      );
    });
    if (!matchesMat) return false;
  }

  if (p.precio !== null && p.precio !== undefined) {
    if (typeof params.minPrice === 'number' && p.precio < params.minPrice) {
      return false;
    }
    if (typeof params.maxPrice === 'number' && p.precio > params.maxPrice) {
      return false;
    }
  }

  return true;
}

export function sortCatalogProducts<
  T extends { nombre: string; precio?: number | null }
>(items: T[], sort: CatalogSortOrder = 'relevancia'): T[] {
  const copy = [...items];
  if (sort === 'precio-asc') {
    copy.sort((a, b) => (a.precio || 0) - (b.precio || 0));
  } else if (sort === 'precio-desc') {
    copy.sort((a, b) => (b.precio || 0) - (a.precio || 0));
  } else if (sort === 'nombre-asc') {
    copy.sort((a, b) => a.nombre.localeCompare(b.nombre));
  } else if (sort === 'nombre-desc') {
    copy.sort((a, b) => b.nombre.localeCompare(a.nombre));
  }
  return copy;
}

const CATALOG_PRODUCT_SELECT = {
  id: true,
  slug: true,
  nombre: true,
  descripcion: true,
  tipo: true,
  aroma: true,
  material: true,
  precio: true,
  esBajoPedido: true,
  stock: true,
  url_imagen: true,
  activo: true,
  temporada: true,
} as const;

function serializeCatalogProduct(
  p: {
    id: string;
    slug: string;
    nombre: string;
    descripcion: string | null;
    tipo: string | null;
    aroma: string | null;
    material: string | null;
    precio: number | null;
    esBajoPedido: boolean;
    stock: number;
    url_imagen: string | null;
    activo: boolean;
    temporada: string | null;
  },
  descriptionMaxLen = 120
): CatalogProduct {
  return {
    id: p.id,
    slug: p.slug,
    nombre: p.nombre,
    descripcion: p.descripcion ? p.descripcion.slice(0, descriptionMaxLen) : '',
    tipo: p.tipo,
    aroma: p.aroma,
    material: p.material,
    precio: p.precio,
    esBajoPedido: p.esBajoPedido,
    stock: p.stock,
    url_imagen: p.url_imagen,
    activo: p.activo,
    temporada: p.temporada,
  };
}

function buildPrismaOrderBy(
  sort: CatalogSortOrder
): Prisma.ProductoOrderByWithRelationInput[] {
  if (sort === 'precio-asc') {
    return [{ precio: { sort: 'asc', nulls: 'first' } }, { nombre: 'asc' }];
  }
  if (sort === 'precio-desc') {
    return [{ precio: { sort: 'desc', nulls: 'last' } }, { nombre: 'asc' }];
  }
  if (sort === 'nombre-desc') {
    return [{ nombre: 'desc' }];
  }
  return [{ nombre: 'asc' }];
}

export async function queryCatalogPage(
  rawParams: CatalogQueryParams = {},
  options?: { descriptionMaxLen?: number }
): Promise<CatalogPageResult> {
  const page = Math.max(1, Math.floor(rawParams.page ?? 1));
  const limit = Math.min(
    CATALOG_MAX_PAGE_SIZE,
    Math.max(1, Math.floor(rawParams.limit ?? CATALOG_PAGE_SIZE))
  );
  const sort = parseSortOrder(rawParams.sort);
  const tipos = parseValidCatalogTypes(rawParams.tipos);
  const temporada =
    rawParams.temporada &&
    (VALID_TEMPORADAS as readonly string[]).includes(rawParams.temporada)
      ? rawParams.temporada
      : undefined;
  const aromas = (rawParams.aromas ?? []).map((a) => a.trim()).filter(Boolean);
  const materials = (rawParams.materials ?? [])
    .map((m) => m.trim())
    .filter(Boolean);
  const q = rawParams.q?.trim() || '';
  const minPrice =
    typeof rawParams.minPrice === 'number' && Number.isFinite(rawParams.minPrice)
      ? rawParams.minPrice
      : undefined;
  const maxPrice =
    typeof rawParams.maxPrice === 'number' && Number.isFinite(rawParams.maxPrice)
      ? rawParams.maxPrice
      : undefined;

  const baseWhere = buildBaseCatalogWhere();
  const andClauses: Prisma.ProductoWhereInput[] = [];

  if (tipos.length > 0) {
    const prismaTipos = expandTiposForPrisma(tipos);
    if (prismaTipos.length > 0) {
      andClauses.push({ tipo: { in: prismaTipos } });
    }
  }

  if (temporada) {
    andClauses.push({ temporada });
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceBounds: Prisma.FloatNullableFilter = {};
    if (minPrice !== undefined) priceBounds.gte = minPrice;
    if (maxPrice !== undefined) priceBounds.lte = maxPrice;
    andClauses.push({
      OR: [{ precio: null }, { precio: priceBounds }],
    });
  }

  const where: Prisma.ProductoWhereInput =
    andClauses.length > 0 ? { ...baseWhere, AND: andClauses } : baseWhere;

  const descLen = options?.descriptionMaxLen ?? 120;

  // When accent-insensitive text/aroma/material matching is needed, apply SQL filters first
  // and refine with the exact accent-insensitive predicate so diacritics match identically.
  const needsAccentInsensitiveFilter =
    Boolean(q) || aromas.length > 0 || materials.length > 0;

  if (!needsAccentInsensitiveFilter) {
    const [rows, totalCount] = await Promise.all([
      prisma.producto.findMany({
        where,
        select: CATALOG_PRODUCT_SELECT,
        orderBy: buildPrismaOrderBy(sort),
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.producto.count({ where }),
    ]);

    const items = rows.map((r) => serializeCatalogProduct(r, descLen));
    return {
      items,
      totalCount,
      page,
      limit,
      hasMore: page * limit < totalCount,
    };
  }

  const candidates = await prisma.producto.findMany({
    where,
    select: CATALOG_PRODUCT_SELECT,
    orderBy: [{ nombre: 'asc' }],
  });

  const filtered = candidates.filter((p) =>
    matchesCatalogFilters(p, {
      tipos,
      temporada,
      aromas,
      materials,
      minPrice,
      maxPrice,
      q,
    })
  );

  const sorted = sortCatalogProducts(filtered, sort);
  const totalCount = sorted.length;
  const start = (page - 1) * limit;
  const pageSlice = sorted
    .slice(start, start + limit)
    .map((r) => serializeCatalogProduct(r, descLen));

  return {
    items: pageSlice,
    totalCount,
    page,
    limit,
    hasMore: start + pageSlice.length < totalCount,
  };
}

export async function getCatalogFacets(options?: {
  lockedTipo?: string;
}): Promise<CatalogFacets> {
  const baseWhere = buildBaseCatalogWhere();
  const lockedTipos = options?.lockedTipo
    ? expandTiposForPrisma(parseValidCatalogTypes(options.lockedTipo))
    : [];
  const scopeWhere: Prisma.ProductoWhereInput =
    lockedTipos.length > 0
      ? { ...baseWhere, tipo: { in: lockedTipos } }
      : baseWhere;

  const [tipoGroups, temporadaGroups, aromaGroups, materialGroups, priceAgg] =
    await Promise.all([
      prisma.producto.groupBy({
        by: ['tipo'],
        where: baseWhere,
        _count: { _all: true },
      }),
      prisma.producto.groupBy({
        by: ['temporada'],
        where: scopeWhere,
        _count: { _all: true },
      }),
      prisma.producto.groupBy({
        by: ['aroma'],
        where: { ...scopeWhere, aroma: { not: null } },
        _count: { _all: true },
      }),
      prisma.producto.groupBy({
        by: ['material'],
        where: { ...scopeWhere, material: { not: null } },
        _count: { _all: true },
      }),
      prisma.producto.aggregate({
        where: { ...scopeWhere, precio: { gt: 0 } },
        _min: { precio: true },
        _max: { precio: true },
      }),
    ]);

  const categoryCounts = {
    VELA_ENVASE: 0,
    VELA_ESCULPIDA: 0,
    JABON: 0,
    pebetero: 0,
    waxmell: 0,
  };

  let allCatalogTotal = 0;
  for (const row of tipoGroups) {
    const count = row._count._all;
    allCatalogTotal += count;
    const tipoLower = row.tipo?.toLowerCase();
    if (tipoLower === 'pebetero') {
      categoryCounts.pebetero += count;
    } else if (tipoLower === 'waxmell') {
      categoryCounts.waxmell += count;
    } else if (row.tipo === 'VELA_ENVASE') {
      categoryCounts.VELA_ENVASE += count;
    } else if (row.tipo === 'JABON') {
      categoryCounts.JABON += count;
    } else {
      categoryCounts.VELA_ESCULPIDA += count;
    }
  }

  const temporadaCounts = {
    TODAS: 0,
    navidad: 0,
    otono: 0,
    amor_amistad: 0,
    primavera: 0,
  };

  for (const row of temporadaGroups) {
    const count = row._count._all;
    temporadaCounts.TODAS += count;
    if (row.temporada === 'navidad') temporadaCounts.navidad += count;
    else if (row.temporada === 'otono') temporadaCounts.otono += count;
    else if (row.temporada === 'amor_amistad') temporadaCounts.amor_amistad += count;
    else if (row.temporada === 'primavera') temporadaCounts.primavera += count;
  }

  const aromaMap = new Map<string, number>();
  for (const row of aromaGroups) {
    const raw = row.aroma?.trim();
    if (raw) {
      aromaMap.set(raw, (aromaMap.get(raw) || 0) + row._count._all);
    }
  }
  const aromaList = Array.from(aromaMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const materialMap = new Map<string, number>();
  for (const row of materialGroups) {
    const raw = row.material?.trim();
    if (raw) {
      materialMap.set(raw, (materialMap.get(raw) || 0) + row._count._all);
    }
  }
  const materialList = Array.from(materialMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const minPriceAbsolute =
    typeof priceAgg._min.precio === 'number'
      ? Math.floor(priceAgg._min.precio)
      : 0;
  const maxPriceAbsolute =
    typeof priceAgg._max.precio === 'number'
      ? Math.ceil(priceAgg._max.precio)
      : 120000;

  return {
    categoryCounts,
    temporadaCounts,
    aromaList,
    materialList,
    minPriceAbsolute,
    maxPriceAbsolute,
    catalogTotalCount: lockedTipos.length > 0 ? temporadaCounts.TODAS : allCatalogTotal,
  };
}
