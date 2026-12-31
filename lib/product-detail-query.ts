import { DEFAULT_BOTANICAL_AROMAS } from './aromas';

export const PRODUCT_DETAIL_SELECT = {
  id: true,
  slug: true,
  nombre: true,
  descripcion: true,
  tipo: true,
  aroma: true,
  material: true,
  dimensiones: true,
  precio: true,
  esBajoPedido: true,
  stock: true,
  url_imagen: true,
  imagenes: true,
  activo: true,
  resenas: {
    select: {
      id: true,
      producto_id: true,
      autor: true,
      calificacion: true,
      comentario: true,
      creado_en: true,
    },
    orderBy: { creado_en: 'desc' as const },
  },
  variaciones: {
    where: { activo: true },
    select: {
      id: true,
      nombre: true,
      imagen: true,
      precio: true,
    },
    orderBy: { createdAt: 'asc' as const },
  },
} as const;

export const RELATED_PRODUCT_SELECT = {
  id: true,
  slug: true,
  nombre: true,
  descripcion: true,
  tipo: true,
  precio: true,
  esBajoPedido: true,
  stock: true,
  url_imagen: true,
  imagenes: true,
  activo: true,
  aroma: true,
  material: true,
  dimensiones: true,
} as const;

export interface ProductResenaRecord {
  id: string;
  producto_id: string;
  autor: string;
  calificacion: number;
  comentario: string;
  creado_en: Date;
}

export interface ProductVariacionRecord {
  id: string;
  nombre: string;
  imagen: string;
  precio: number | null;
}

export interface ProductDetailRecord {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  tipo: string;
  aroma: string | null;
  material: string | null;
  dimensiones: string | null;
  precio: number | null;
  esBajoPedido: boolean;
  stock: number;
  url_imagen: string | null;
  imagenes: string[];
  activo: boolean;
  resenas: ProductResenaRecord[];
  variaciones: ProductVariacionRecord[];
}

export interface RelatedProductRecord {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  tipo?: string | null;
  precio: number | null;
  esBajoPedido: boolean;
  stock: number;
  url_imagen: string | null;
  imagenes: string[];
  activo: boolean;
  aroma: string | null;
  material: string | null;
  dimensiones: string | null;
}

export type ProductMatchSource = 'slug' | 'id' | null;

export interface ProductLookupResult {
  product: ProductDetailRecord | null;
  matchedBy: ProductMatchSource;
}

export interface ProductDetailDbClient {
  producto: {
    findUnique: (args: {
      where: { slug: string } | { id: string };
      select: typeof PRODUCT_DETAIL_SELECT;
    }) => PromiseLike<ProductDetailRecord | null>;
    findMany: (args: {
      where: {
        activo: true;
        id: { not: string };
        esBajoPedido?: boolean;
        precio?: { gt: number };
        stock?: { gt: number };
      };
      select: typeof RELATED_PRODUCT_SELECT;
      take: number;
    }) => PromiseLike<RelatedProductRecord[]>;
  };
  aroma: {
    findMany: (args: {
      where: { activo: true };
      select: { nombre: true };
      orderBy: { nombre: 'asc' };
    }) => PromiseLike<Array<{ nombre: string }>>;
  };
}

export interface ProductSecondaryData {
  availableAromas: string[];
  relatedProducts: RelatedProductRecord[];
}

/**
 * Looks up a product by canonical slug with a fallback lookup by legacy UUID id.
 * Intended to be wrapped with React.cache() in the route module so generateMetadata
 * and ProductDetailPage share a single lookup per request.
 */
export async function lookupProductBySlugOrId(
  db: ProductDetailDbClient,
  slug: string
): Promise<ProductLookupResult> {
  const bySlug = await db.producto.findUnique({
    where: { slug },
    select: PRODUCT_DETAIL_SELECT,
  });

  if (bySlug) {
    return { product: bySlug, matchedBy: 'slug' };
  }

  const byId = await db.producto.findUnique({
    where: { id: slug },
    select: PRODUCT_DETAIL_SELECT,
  });

  if (byId) {
    return { product: byId, matchedBy: 'id' };
  }

  return { product: null, matchedBy: null };
}

async function fetchAvailableAromas(db: ProductDetailDbClient): Promise<string[]> {
  let availableAromas: string[] = [];
  try {
    const aromasDb = await db.aroma.findMany({
      where: { activo: true },
      select: { nombre: true },
      orderBy: { nombre: 'asc' },
    });
    availableAromas = aromasDb.map((a: { nombre: string }) => a.nombre);
  } catch (err) {
    console.error('Error fetching from Aroma model:', err);
  }

  if (availableAromas.length === 0) {
    return [...DEFAULT_BOTANICAL_AROMAS];
  }

  return availableAromas;
}

async function fetchRelatedProducts(
  db: ProductDetailDbClient,
  productId: string,
  esBajoPedido?: boolean
): Promise<RelatedProductRecord[]> {
  try {
    const where =
      typeof esBajoPedido === 'boolean'
        ? esBajoPedido
          ? { activo: true as const, id: { not: productId }, esBajoPedido: true }
          : {
              activo: true as const,
              id: { not: productId },
              esBajoPedido: false,
              precio: { gt: 0 },
              stock: { gt: 0 },
            }
        : { activo: true as const, id: { not: productId } };

    return await db.producto.findMany({
      where,
      select: RELATED_PRODUCT_SELECT,
      take: 4,
    });
  } catch (relatedError) {
    console.error('Error fetching related products:', relatedError);
    return [];
  }
}

/**
 * Fetches active aromas and up to 4 related products concurrently via Promise.all,
 * with isolated try/catch fallback handling for each query.
 */
export async function fetchProductSecondaryData(
  db: ProductDetailDbClient,
  productId: string,
  esBajoPedido?: boolean
): Promise<ProductSecondaryData> {
  const [availableAromas, relatedProducts] = await Promise.all([
    fetchAvailableAromas(db),
    fetchRelatedProducts(db, productId, esBajoPedido),
  ]);

  return { availableAromas, relatedProducts };
}
