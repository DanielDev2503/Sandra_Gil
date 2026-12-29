/**
 * Before-and-after benchmark for /productos/[slug] server queries across 20 warm requests.
 * Simulates a production pg.Pool with max: 2 connections and realistic DB round-trip latency
 * to compare the legacy 4-sequential-query flow against the React.cache + 2-way Promise.all flow.
 *
 * Run: node --import ./tests/ts-loader.mjs scripts/benchmark-product-detail.ts
 */
import { performance } from 'node:perf_hooks';
import {
  fetchProductSecondaryData,
  lookupProductBySlugOrId,
  type ProductDetailDbClient,
  type ProductDetailRecord,
  type RelatedProductRecord,
} from '../lib/product-detail-query';

const WARM_REQUESTS = 20;
const DB_LATENCY_MS = 18;
const POOL_MAX_CONNECTIONS = 2;

const SAMPLE_PRODUCT: ProductDetailRecord = {
  id: '11111111-1111-4111-8111-111111111111',
  slug: 'vela-envase-lavanda',
  nombre: 'Vela en Envase Lavanda',
  descripcion: '<p>Vela artesanal de cera de soya.</p>',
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
  resenas: [],
  variaciones: [],
};

const SAMPLE_RELATED: RelatedProductRecord[] = [
  {
    id: '22222222-2222-4222-8222-222222222222',
    slug: 'vela-vainilla',
    nombre: 'Vela Vainilla',
    descripcion: 'Vainilla dulce',
    tipo: 'VELA_ENVASE',
    precio: 38000,
    esBajoPedido: false,
    stock: 5,
    url_imagen: '/img/vela-vainilla.webp',
    imagenes: ['/img/vela-vainilla.webp'],
    activo: true,
    aroma: 'Vainilla Dulce',
    material: 'Cera de soya',
    dimensiones: '8cm x 9cm',
  },
];

class PoolSemaphore {
  private readonly max: number;
  private inUse = 0;
  private queue: Array<() => void> = [];

  constructor(max: number) {
    this.max = max;
  }

  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this.inUse >= this.max) {
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }
    this.inUse += 1;
    try {
      return await task();
    } finally {
      this.inUse -= 1;
      const next = this.queue.shift();
      if (next) next();
    }
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[index];
}

function createInstrumentedDb(pool: PoolSemaphore) {
  let queryCount = 0;
  let activeQueries = 0;
  let stages = 0;

  const execQuery = async <T>(fn: () => T): Promise<T> => {
    queryCount += 1;
    if (activeQueries === 0) {
      stages += 1;
    }
    activeQueries += 1;
    try {
      return await pool.run(async () => {
        await sleep(DB_LATENCY_MS);
        return fn();
      });
    } finally {
      activeQueries -= 1;
    }
  };

  const db: ProductDetailDbClient = {
    producto: {
      findUnique: (args) =>
        execQuery(() => {
          if ('slug' in args.where && args.where.slug === SAMPLE_PRODUCT.slug) {
            return SAMPLE_PRODUCT;
          }
          if ('id' in args.where && args.where.id === SAMPLE_PRODUCT.id) {
            return SAMPLE_PRODUCT;
          }
          return null;
        }),
      findMany: () => execQuery(() => SAMPLE_RELATED),
    },
    aroma: {
      findMany: () => execQuery(() => [{ nombre: 'lavanda' }, { nombre: 'Vainilla Dulce' }]),
    },
  };

  return {
    db,
    getMetrics: () => ({ queryCount, stages }),
  };
}

async function runBeforeCanonicalRequest(pool: PoolSemaphore) {
  const { db, getMetrics } = createInstrumentedDb(pool);
  const start = performance.now();

  // Stage 1: generateMetadata lookup
  await lookupProductBySlugOrId(db, SAMPLE_PRODUCT.slug);
  // Stage 2: duplicate ProductDetailPage lookup
  const { product } = await lookupProductBySlugOrId(db, SAMPLE_PRODUCT.slug);
  // Stage 3: sequential aromas
  await db.aroma.findMany({
    where: { activo: true },
    select: { nombre: true },
    orderBy: { nombre: 'asc' },
  });
  // Stage 4: sequential related products
  await db.producto.findMany({
    where: { activo: true, id: { not: product!.id } },
    select: {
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
    },
    take: 4,
  });

  const durationMs = performance.now() - start;
  return { durationMs, ...getMetrics() };
}

async function runAfterCanonicalRequest(pool: PoolSemaphore) {
  const { db, getMetrics } = createInstrumentedDb(pool);
  const requestCache = new Map<string, ReturnType<typeof lookupProductBySlugOrId>>();
  const getProductBySlugOrId = (slug: string) => {
    const hit = requestCache.get(slug);
    if (hit) return hit;
    const p = lookupProductBySlugOrId(db, slug);
    requestCache.set(slug, p);
    return p;
  };

  const start = performance.now();

  // Stage 1: cached product lookup shared across generateMetadata and ProductDetailPage
  await getProductBySlugOrId(SAMPLE_PRODUCT.slug);
  const { product } = await getProductBySlugOrId(SAMPLE_PRODUCT.slug);

  // Stage 2: 2-way Promise.all for aromas + related products
  await fetchProductSecondaryData(db, product!.id);

  const durationMs = performance.now() - start;
  return { durationMs, ...getMetrics() };
}

async function runLegacyUuidComparison(pool: PoolSemaphore) {
  // Before: metadata does slug miss + id hit (2), page does slug miss + id hit (2) = 4
  const before = createInstrumentedDb(pool);
  const beforeStart = performance.now();
  await lookupProductBySlugOrId(before.db, SAMPLE_PRODUCT.id);
  await lookupProductBySlugOrId(before.db, SAMPLE_PRODUCT.id);
  const beforeDurationMs = performance.now() - beforeStart;

  // After: React.cache deduplicates across metadata + page = 2 queries total
  const after = createInstrumentedDb(pool);
  const requestCache = new Map<string, ReturnType<typeof lookupProductBySlugOrId>>();
  const getProductBySlugOrId = (slug: string) => {
    const hit = requestCache.get(slug);
    if (hit) return hit;
    const p = lookupProductBySlugOrId(after.db, slug);
    requestCache.set(slug, p);
    return p;
  };
  const afterStart = performance.now();
  await getProductBySlugOrId(SAMPLE_PRODUCT.id);
  await getProductBySlugOrId(SAMPLE_PRODUCT.id);
  const afterDurationMs = performance.now() - afterStart;

  return {
    before: { durationMs: beforeDurationMs, ...before.getMetrics() },
    after: { durationMs: afterDurationMs, ...after.getMetrics() },
  };
}

async function main() {
  const pool = new PoolSemaphore(POOL_MAX_CONNECTIONS);

  // Warmup
  await runBeforeCanonicalRequest(pool);
  await runAfterCanonicalRequest(pool);

  const beforeRuns = [];
  const afterRuns = [];

  for (let i = 0; i < WARM_REQUESTS; i += 1) {
    beforeRuns.push(await runBeforeCanonicalRequest(pool));
    afterRuns.push(await runAfterCanonicalRequest(pool));
  }

  const beforeDurations = beforeRuns.map((r) => r.durationMs);
  const afterDurations = afterRuns.map((r) => r.durationMs);
  const uuidComparison = await runLegacyUuidComparison(pool);

  console.log('=== /productos/[slug] Before vs After (20 warm requests, max: 2 pool) ===');
  console.log(
    `BEFORE (canonical slug): queries=${beforeRuns[0].queryCount}, stages=${beforeRuns[0].stages}, p50=${percentile(beforeDurations, 50).toFixed(2)}ms, p95=${percentile(beforeDurations, 95).toFixed(2)}ms`
  );
  console.log(
    `AFTER  (canonical slug): queries=${afterRuns[0].queryCount}, stages=${afterRuns[0].stages}, p50=${percentile(afterDurations, 50).toFixed(2)}ms, p95=${percentile(afterDurations, 95).toFixed(2)}ms`
  );
  console.log(
    `BEFORE (legacy UUID):    queries=${uuidComparison.before.queryCount}, stages=${uuidComparison.before.stages}, duration=${uuidComparison.before.durationMs.toFixed(2)}ms`
  );
  console.log(
    `AFTER  (legacy UUID):    queries=${uuidComparison.after.queryCount}, stages=${uuidComparison.after.stages}, duration=${uuidComparison.after.durationMs.toFixed(2)}ms`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
