import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_BOTANICAL_AROMAS } from '../lib/aromas';
import {
  PRODUCT_DETAIL_SELECT,
  RELATED_PRODUCT_SELECT,
  fetchProductSecondaryData,
  lookupProductBySlugOrId,
  type ProductDetailDbClient,
  type ProductDetailRecord,
  type RelatedProductRecord,
} from '../lib/product-detail-query';

const ACTIVE_PRODUCT: ProductDetailRecord = {
  id: '11111111-1111-4111-8111-111111111111',
  slug: 'vela-envase-lavanda',
  nombre: 'Vela en Envase Lavanda',
  descripcion: '<p>Vela artesanal de cera de soya con aroma a lavanda.</p>',
  tipo: 'VELA_ENVASE',
  aroma: 'lavanda',
  material: 'Cera de soya',
  dimensiones: '8cm x 9cm',
  precio: 42000,
  esBajoPedido: false,
  stock: 10,
  url_imagen: '/img/vela-lavanda.webp',
  imagenes: ['/img/vela-lavanda.webp'],
  activo: true,
  resenas: [
    {
      id: 'res-1',
      producto_id: '11111111-1111-4111-8111-111111111111',
      autor: 'Camila',
      calificacion: 5,
      comentario: 'Huele increíble.',
      creado_en: new Date('2026-01-15T10:00:00Z'),
    },
  ],
  variaciones: [
    {
      id: 'var-1',
      nombre: 'Envase Ámbar',
      imagen: '/img/vela-lavanda-ambar.webp',
      precio: 45000,
    },
  ],
};

const INACTIVE_PRODUCT: ProductDetailRecord = {
  ...ACTIVE_PRODUCT,
  id: '22222222-2222-4222-8222-222222222222',
  slug: 'vela-descontinuada',
  activo: false,
};

const SAMPLE_RELATED: RelatedProductRecord[] = [
  {
    id: '33333333-3333-4333-8333-333333333333',
    slug: 'vela-vainilla-dulce',
    nombre: 'Vela Vainilla Dulce',
    descripcion: 'Aroma cálido de vainilla',
    tipo: 'VELA_ENVASE',
    precio: 38000,
    esBajoPedido: false,
    stock: 7,
    url_imagen: '/img/vela-vainilla.webp',
    imagenes: ['/img/vela-vainilla.webp'],
    activo: true,
    aroma: 'Vainilla Dulce',
    material: 'Cera de soya',
    dimensiones: '8cm x 9cm',
  },
];

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/**
 * Mirrors React.cache() per-request memoization semantics for unit testing
 * generateMetadata + ProductDetailPage sharing one request-scoped loader.
 */
function createRequestScopedCache<Args extends unknown[], Result>(
  fn: (...args: Args) => Promise<Result>
): (...args: Args) => Promise<Result> {
  const store = new Map<string, Promise<Result>>();
  return (...args: Args) => {
    const key = JSON.stringify(args);
    const existing = store.get(key);
    if (existing) return existing;
    const promise = fn(...args);
    store.set(key, promise);
    return promise;
  };
}

describe('product detail query deduplication & parallel secondary queries', () => {
  it('invokes producto.findUnique once across metadata + page and runs aroma.findMany and related producto.findMany concurrently', async () => {
    const findUniqueCalls: Array<{ where: { slug: string } | { id: string } }> = [];
    const aromaDeferred = createDeferred<Array<{ nombre: string }>>();
    const relatedDeferred = createDeferred<RelatedProductRecord[]>();

    let activeSecondaryQueries = 0;
    let peakSecondaryConcurrency = 0;
    let aromaCalls = 0;
    let relatedCalls = 0;

    const db: ProductDetailDbClient = {
      producto: {
        findUnique: async (args) => {
          findUniqueCalls.push({ where: args.where });
          assert.deepEqual(args.select, PRODUCT_DETAIL_SELECT);
          if ('slug' in args.where && args.where.slug === ACTIVE_PRODUCT.slug) {
            return ACTIVE_PRODUCT;
          }
          return null;
        },
        findMany: async (args) => {
          relatedCalls += 1;
          assert.deepEqual(args.where, { activo: true, id: { not: ACTIVE_PRODUCT.id } });
          assert.deepEqual(args.select, RELATED_PRODUCT_SELECT);
          assert.equal(args.take, 4);
          activeSecondaryQueries += 1;
          peakSecondaryConcurrency = Math.max(peakSecondaryConcurrency, activeSecondaryQueries);
          try {
            return await relatedDeferred.promise;
          } finally {
            activeSecondaryQueries -= 1;
          }
        },
      },
      aroma: {
        findMany: async (args) => {
          aromaCalls += 1;
          assert.deepEqual(args, {
            where: { activo: true },
            select: { nombre: true },
            orderBy: { nombre: 'asc' },
          });
          activeSecondaryQueries += 1;
          peakSecondaryConcurrency = Math.max(peakSecondaryConcurrency, activeSecondaryQueries);
          try {
            return await aromaDeferred.promise;
          } finally {
            activeSecondaryQueries -= 1;
          }
        },
      },
    };

    const getProductBySlugOrId = createRequestScopedCache((slug: string) =>
      lookupProductBySlugOrId(db, slug)
    );

    // 1. Metadata lookup
    const metadataLookup = await getProductBySlugOrId(ACTIVE_PRODUCT.slug);
    assert.equal(metadataLookup.matchedBy, 'slug');
    assert.equal(metadataLookup.product?.id, ACTIVE_PRODUCT.id);

    // 2. Page lookup (must hit request cache without a second findUnique)
    const pageLookup = await getProductBySlugOrId(ACTIVE_PRODUCT.slug);
    assert.equal(pageLookup.matchedBy, 'slug');
    assert.equal(pageLookup.product?.id, ACTIVE_PRODUCT.id);
    assert.equal(findUniqueCalls.length, 1);

    // 3. Secondary queries must start concurrently before either resolves
    const secondaryPromise = fetchProductSecondaryData(db, pageLookup.product!.id);
    assert.equal(aromaCalls, 1);
    assert.equal(relatedCalls, 1);
    assert.equal(peakSecondaryConcurrency, 2);

    aromaDeferred.resolve([{ nombre: 'lavanda' }, { nombre: 'Vainilla Dulce' }]);
    relatedDeferred.resolve(SAMPLE_RELATED);

    const secondary = await secondaryPromise;
    assert.deepEqual(secondary.availableAromas, ['lavanda', 'Vainilla Dulce']);
    assert.deepEqual(secondary.relatedProducts, SAMPLE_RELATED);

    // Total Prisma queries for the full request: 1 + 2 = 3
    assert.equal(findUniqueCalls.length + aromaCalls + relatedCalls, 3);
  });

  it('resolves legacy UUID via id fallback in at most 2 queries across metadata + page and skips secondary queries', async () => {
    const findUniqueCalls: Array<{ where: { slug: string } | { id: string } }> = [];
    let aromaCalls = 0;
    let relatedCalls = 0;

    const db: ProductDetailDbClient = {
      producto: {
        findUnique: async (args) => {
          findUniqueCalls.push({ where: args.where });
          if ('id' in args.where && args.where.id === ACTIVE_PRODUCT.id) {
            return ACTIVE_PRODUCT;
          }
          return null;
        },
        findMany: async () => {
          relatedCalls += 1;
          return [];
        },
      },
      aroma: {
        findMany: async () => {
          aromaCalls += 1;
          return [];
        },
      },
    };

    const getProductBySlugOrId = createRequestScopedCache((slug: string) =>
      lookupProductBySlugOrId(db, slug)
    );

    const metadataLookup = await getProductBySlugOrId(ACTIVE_PRODUCT.id);
    const pageLookup = await getProductBySlugOrId(ACTIVE_PRODUCT.id);

    assert.equal(metadataLookup.matchedBy, 'id');
    assert.equal(pageLookup.matchedBy, 'id');
    assert.equal(pageLookup.product?.slug, ACTIVE_PRODUCT.slug);
    assert.equal(findUniqueCalls.length, 2);
    assert.deepEqual(findUniqueCalls[0].where, { slug: ACTIVE_PRODUCT.id });
    assert.deepEqual(findUniqueCalls[1].where, { id: ACTIVE_PRODUCT.id });
    assert.equal(aromaCalls, 0);
    assert.equal(relatedCalls, 0);
  });

  it('returns null for unknown slugs and inactive product without triggering secondary queries', async () => {
    let findUniqueCalls = 0;
    let aromaCalls = 0;
    let relatedCalls = 0;

    const db: ProductDetailDbClient = {
      producto: {
        findUnique: async (args) => {
          findUniqueCalls += 1;
          if ('slug' in args.where && args.where.slug === INACTIVE_PRODUCT.slug) {
            return INACTIVE_PRODUCT;
          }
          return null;
        },
        findMany: async () => {
          relatedCalls += 1;
          return [];
        },
      },
      aroma: {
        findMany: async () => {
          aromaCalls += 1;
          return [];
        },
      },
    };

    // Unknown slug: 2 lookups (slug miss + id miss), 0 secondary
    const missing = await lookupProductBySlugOrId(db, 'slug-inexistente');
    assert.equal(missing.product, null);
    assert.equal(missing.matchedBy, null);
    assert.equal(findUniqueCalls, 2);

    // Inactive slug: 1 lookup (slug hit with activo=false), 0 secondary
    const inactive = await lookupProductBySlugOrId(db, INACTIVE_PRODUCT.slug);
    assert.equal(inactive.matchedBy, 'slug');
    assert.equal(inactive.product?.activo, false);
    assert.equal(findUniqueCalls, 3);
    assert.equal(aromaCalls, 0);
    assert.equal(relatedCalls, 0);
  });

  it('keeps isolated try/catch fallbacks when aroma or related-products queries fail or aromas are empty', async () => {
    const origError = console.error;
    console.error = () => {};
    try {
      // Case 1: aroma query fails -> DEFAULT_BOTANICAL_AROMAS, related products still succeed
      const aromaFailDb: ProductDetailDbClient = {
        producto: {
          findUnique: async () => ACTIVE_PRODUCT,
          findMany: async () => SAMPLE_RELATED,
        },
        aroma: {
          findMany: async () => {
            throw new Error('aroma db timeout');
          },
        },
      };
      const res1 = await fetchProductSecondaryData(aromaFailDb, ACTIVE_PRODUCT.id);
      assert.deepEqual(res1.availableAromas, [...DEFAULT_BOTANICAL_AROMAS]);
      assert.deepEqual(res1.relatedProducts, SAMPLE_RELATED);

      // Case 2: aroma query returns empty -> DEFAULT_BOTANICAL_AROMAS
      const emptyAromaDb: ProductDetailDbClient = {
        producto: {
          findUnique: async () => ACTIVE_PRODUCT,
          findMany: async () => SAMPLE_RELATED,
        },
        aroma: {
          findMany: async () => [],
        },
      };
      const res2 = await fetchProductSecondaryData(emptyAromaDb, ACTIVE_PRODUCT.id);
      assert.deepEqual(res2.availableAromas, [...DEFAULT_BOTANICAL_AROMAS]);
      assert.deepEqual(res2.relatedProducts, SAMPLE_RELATED);

      // Case 3: related products query fails -> [], aromas still succeed
      const relatedFailDb: ProductDetailDbClient = {
        producto: {
          findUnique: async () => ACTIVE_PRODUCT,
          findMany: async () => {
            throw new Error('related db timeout');
          },
        },
        aroma: {
          findMany: async () => [{ nombre: 'lavanda' }],
        },
      };
      const res3 = await fetchProductSecondaryData(relatedFailDb, ACTIVE_PRODUCT.id);
      assert.deepEqual(res3.availableAromas, ['lavanda']);
      assert.deepEqual(res3.relatedProducts, []);
    } finally {
      console.error = origError;
    }
  });
});

describe('app/productos/[slug]/page.tsx route contract guards', () => {
  const root = path.resolve(process.cwd());

  it('uses React.cache for shared product lookup and Promise.all helper for secondary queries', () => {
    const pageSource = fs.readFileSync(
      path.join(root, 'app/productos/[slug]/page.tsx'),
      'utf8'
    );

    assert.match(pageSource, /import\s+\{\s*cache\s*\}\s+from\s+'react';/);
    assert.match(
      pageSource,
      /const\s+getProductBySlugOrId\s*=\s*cache\([\s\S]*?lookupProductBySlugOrId\(prisma,\s*slug\)/
    );

    // Both generateMetadata and ProductDetailPage invoke getProductBySlugOrId
    const loaderCalls = pageSource.match(/await\s+getProductBySlugOrId\(slug\)/g) ?? [];
    assert.equal(loaderCalls.length, 2);

    // No inline prisma queries left in page.tsx
    assert.equal(pageSource.includes('prisma.producto.findUnique'), false);
    assert.equal(pageSource.includes('prisma.aroma.findMany'), false);
    assert.equal(pageSource.includes('prisma.producto.findMany'), false);

    // Secondary queries run only after validation via fetchProductSecondaryData
    const redirectIdx = pageSource.indexOf("matchedBy === 'id'");
    const activeCheckIdx = pageSource.indexOf('if (!product.activo)');
    const secondaryIdx = pageSource.indexOf('fetchProductSecondaryData(');
    assert.ok(redirectIdx > -1, 'legacy UUID redirect guard should exist');
    assert.ok(activeCheckIdx > redirectIdx, 'active guard should follow legacy UUID redirect');
    assert.ok(
      secondaryIdx > activeCheckIdx,
      'fetchProductSecondaryData should run only after product validation succeeds'
    );
  });

  it('keeps pg.Pool production max limit at 2 in lib/db.ts', () => {
    const dbSource = fs.readFileSync(path.join(root, 'lib/db.ts'), 'utf8');
    assert.match(dbSource, /max:\s*process\.env\.NODE_ENV\s*===\s*'production'\s*\?\s*2\s*:\s*5/);
  });
});
