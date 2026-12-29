import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  scoreQuizProducts,
  parseOccasionId,
  parseAromaFamilyId,
  parseBudgetId,
  type QuizProduct,
} from '../lib/quiz-scoring';
import {
  BAJO_PEDIDO_SLUGS,
  isBajoPedidoItem,
  isSoapProduct,
  parseValidCatalogTypes,
  expandTiposForPrisma,
  matchesCatalogFilters,
  sortCatalogProducts,
} from '../lib/catalog-query';

const SAMPLE_QUIZ_PRODUCTS: QuizProduct[] = [
  {
    id: '1',
    nombre: 'Vela en Envase Lavanda',
    slug: 'vela-envase-lavanda',
    precio: 42000,
    url_imagen: '/logo-sandra.webp',
    tipo: 'VELA_ENVASE',
    aroma: 'lavanda',
    stock: 10,
  },
  {
    id: '2',
    nombre: 'Vela en Envase Vainilla',
    slug: 'vela-envase-vainilla',
    precio: 35000,
    url_imagen: '/logo-sandra.webp',
    tipo: 'VELA_ENVASE',
    aroma: 'Vainilla Dulce',
    stock: 8,
  },
  {
    id: '3',
    nombre: 'Wax Melt Eucalipto',
    slug: 'wax-melt-eucalipto',
    precio: 22000,
    url_imagen: '/logo-sandra.webp',
    tipo: 'waxmell',
    aroma: 'Eucalipto & Menta',
    stock: 15,
  },
  {
    id: '4',
    nombre: 'Pebetero Cerámico',
    slug: 'pebetero-ceramico',
    precio: 48000,
    url_imagen: '/logo-sandra.webp',
    tipo: 'pebetero',
    aroma: 'lavanda',
    stock: 5,
  },
  {
    id: '5',
    nombre: 'Vela Esculpida Rosas',
    slug: 'vela-esculpida-rosas',
    precio: 29000,
    url_imagen: '/logo-sandra.webp',
    tipo: 'VELA_ESCULPIDA',
    aroma: 'Rosas Silvestres',
    stock: 6,
  },
  {
    id: '6',
    nombre: 'Jabón Artesanal Miel',
    slug: 'jabon-artesanal-miel',
    precio: 18000,
    url_imagen: '/logo-sandra.webp',
    tipo: 'JABON',
    aroma: 'miel',
    stock: 12,
  },
  {
    id: '7',
    nombre: 'Vela Agotada Lavanda',
    slug: 'vela-agotada-lavanda',
    precio: 40000,
    url_imagen: '/logo-sandra.webp',
    tipo: 'VELA_ENVASE',
    aroma: 'lavanda',
    stock: 0,
  },
];

describe('scoreQuizProducts parity with original client scorer', () => {
  it('excludes out-of-stock and non-positive priced products and returns top 3', () => {
    const result = scoreQuizProducts(SAMPLE_QUIZ_PRODUCTS, {
      occasion: 'relajar',
      family: 'relajantes',
      budget: 'mid',
    });

    assert.equal(result.length, 3);
    assert.equal(result.some((p) => p.id === '7'), false);
    // id=1: VELA_ENVASE (+4) + relajantes (+4) + mid (+3) = 11
    assert.equal(result[0].id, '1');
    // id=4: pebetero (0) + relajantes (+4) + mid (+3) = 7
    // id=2: VELA_ENVASE (+4) + dulces (0) + mid (+3) = 7 -> tie-breaker by lower price: 35000 < 48000
    assert.equal(result[1].id, '2');
    assert.equal(result[2].id, '4');
  });

  it('scores sin-llama occasion with waxmell and pebetero highest', () => {
    const result = scoreQuizProducts(SAMPLE_QUIZ_PRODUCTS, {
      occasion: 'sin-llama',
      family: 'frescos-citricos',
      budget: 'low',
    });

    // id=3: waxmell (+5) + frescos-citricos (+4) + low (+3) = 12
    assert.equal(result[0].id, '3');
    // id=4: pebetero (+5) = 5
    assert.equal(result[1].id, '4');
  });

  it('scores decoracion occasion with VELA_ESCULPIDA highest', () => {
    const result = scoreQuizProducts(SAMPLE_QUIZ_PRODUCTS, {
      occasion: 'decoracion',
      family: 'florales',
      budget: 'low',
    });

    // id=5: VELA_ESCULPIDA (+4) + florales (+4) + low (+3) = 11
    assert.equal(result[0].id, '5');
  });

  it('parses valid query params and rejects invalid values safely', () => {
    assert.equal(parseOccasionId('sin-llama'), 'sin-llama');
    assert.equal(parseOccasionId('invalid'), null);
    assert.equal(parseAromaFamilyId('relajantes'), 'relajantes');
    assert.equal(parseAromaFamilyId('unknown'), null);
    assert.equal(parseBudgetId('mid'), 'mid');
    assert.equal(parseBudgetId('huge'), null);
  });
});

describe('catalog-query filter and sort predicates', () => {
  const sampleCatalog = [
    {
      id: 'c1',
      slug: 'vela-envase-lavanda',
      nombre: 'Vela en Envase Lavanda',
      descripcion: 'Aromaterapia relajante',
      tipo: 'VELA_ENVASE',
      aroma: 'lavanda',
      material: 'Cera de soya',
      precio: 42000,
      esBajoPedido: false,
      temporada: 'navidad',
    },
    {
      id: 'c2',
      slug: 'vela-esculpida-rosa',
      nombre: 'Vela Esculpida Rosa',
      descripcion: 'Decoración floral',
      tipo: 'VELA',
      aroma: 'Rosas Silvestres',
      material: 'Cera de soya',
      precio: 28000,
      esBajoPedido: false,
      temporada: 'primavera',
    },
    {
      id: 'c3',
      slug: 'jabon-botanico-miel',
      nombre: 'Jabón Botánico de Miel',
      descripcion: 'Glicerina vegetal suave',
      tipo: 'JABON',
      aroma: 'miel',
      material: 'Glicerina vegetal',
      precio: 18000,
      esBajoPedido: false,
      temporada: null,
    },
    {
      id: 'c4',
      slug: BAJO_PEDIDO_SLUGS[0],
      nombre: 'Bicicleta Vintage con Flores',
      descripcion: 'Pieza bajo pedido',
      tipo: 'VELA_ESCULPIDA',
      aroma: 'lavanda',
      material: 'Cera de soya',
      precio: 65000,
      esBajoPedido: false,
      temporada: null,
    },
  ];

  it('excludes esBajoPedido and known BAJO_PEDIDO_SLUGS items', () => {
    assert.equal(isBajoPedidoItem({ esBajoPedido: true, slug: 'normal' }), true);
    assert.equal(isBajoPedidoItem({ esBajoPedido: false, slug: BAJO_PEDIDO_SLUGS[0] }), true);
    assert.equal(isBajoPedidoItem({ esBajoPedido: false, slug: 'vela-envase-lavanda' }), false);

    const visible = sampleCatalog.filter((p) => matchesCatalogFilters(p, {}));
    assert.deepEqual(
      visible.map((p) => p.id),
      ['c1', 'c2', 'c3']
    );
  });

  it('maps VELA_ESCULPIDA to both VELA_ESCULPIDA and VELA', () => {
    assert.deepEqual(expandTiposForPrisma(['VELA_ESCULPIDA']), ['VELA_ESCULPIDA', 'VELA']);
    assert.deepEqual(parseValidCatalogTypes('velas-esculpidas,wax-melts'), [
      'VELA_ESCULPIDA',
      'waxmell',
    ]);

    const sculpted = sampleCatalog.filter((p) =>
      matchesCatalogFilters(p, { tipos: ['VELA_ESCULPIDA'] })
    );
    assert.deepEqual(
      sculpted.map((p) => p.id),
      ['c2']
    );
  });

  it('detects soap products and supports accent-insensitive search, aroma, temporada, and price filters', () => {
    assert.equal(isSoapProduct(sampleCatalog[2]), true);
    assert.equal(isSoapProduct(sampleCatalog[0]), false);

    const accentSearch = sampleCatalog.filter((p) =>
      matchesCatalogFilters(p, { q: 'jabon botanico' })
    );
    assert.deepEqual(
      accentSearch.map((p) => p.id),
      ['c3']
    );

    const byTemporadaAndPrice = sampleCatalog.filter((p) =>
      matchesCatalogFilters(p, { temporada: 'navidad', minPrice: 30000, maxPrice: 50000 })
    );
    assert.deepEqual(
      byTemporadaAndPrice.map((p) => p.id),
      ['c1']
    );
  });

  it('sorts products identically by precio-asc, precio-desc, nombre-asc, nombre-desc', () => {
    const base = sampleCatalog.slice(0, 3);
    assert.deepEqual(
      sortCatalogProducts(base, 'precio-asc').map((p) => p.id),
      ['c3', 'c2', 'c1']
    );
    assert.deepEqual(
      sortCatalogProducts(base, 'precio-desc').map((p) => p.id),
      ['c1', 'c2', 'c3']
    );
    assert.deepEqual(
      sortCatalogProducts(base, 'nombre-desc').map((p) => p.id),
      ['c2', 'c1', 'c3']
    );
  });
});

describe('SSR payload regression guards', () => {
  const root = path.resolve(process.cwd());

  it('prevents quizProducts and unused descripcion/material fields from returning to app/page.tsx carousel props', () => {
    const homeSource = fs.readFileSync(path.join(root, 'app/page.tsx'), 'utf8');
    const storeShellSource = fs.readFileSync(path.join(root, 'components/StoreShell.tsx'), 'utf8');

    assert.equal(homeSource.includes('quizProducts'), false);
    assert.equal(storeShellSource.includes('quizProducts'), false);
    assert.equal(homeSource.includes('hasQuizProducts'), true);
    assert.equal(homeSource.includes('buildSharedCommercePolicyNodes'), true);
    assert.equal(homeSource.includes('usePolicyRefs: true'), true);

    const selectBlock = homeSource.match(/const CAROUSEL_PRODUCT_SELECT = \{[\s\S]*?\} as const;/);
    assert.ok(selectBlock, 'CAROUSEL_PRODUCT_SELECT should exist in app/page.tsx');
    assert.equal(selectBlock[0].includes('descripcion'), false);
    assert.equal(selectBlock[0].includes('material'), false);
  });

  it('ensures catalog routes use bounded queryCatalogPage and omit imagenes/dimensiones', () => {
    const catalogPage = fs.readFileSync(path.join(root, 'app/catalogo/page.tsx'), 'utf8');
    const categoryPage = fs.readFileSync(
      path.join(root, 'app/catalogo/[categoria]/page.tsx'),
      'utf8'
    );
    const catalogQuery = fs.readFileSync(path.join(root, 'lib/catalog-query.ts'), 'utf8');

    assert.equal(catalogPage.includes('queryCatalogPage'), true);
    assert.equal(catalogPage.includes('getCatalogFacets'), true);
    assert.equal(catalogPage.includes('prisma.producto.findMany'), false);

    assert.equal(categoryPage.includes('queryCatalogPage'), true);
    assert.equal(categoryPage.includes('getCatalogFacets'), true);
    assert.equal(categoryPage.includes('prisma.producto.findMany'), false);
    assert.equal(categoryPage.includes('export const revalidate = 300;'), true);
    assert.equal(categoryPage.includes('export function generateStaticParams'), true);
    assert.equal(categoryPage.includes('usePolicyRefs: true'), true);

    const selectMatch = catalogQuery.match(/const CATALOG_PRODUCT_SELECT = \{[\s\S]*?\} as const;/);
    assert.ok(selectMatch, 'CATALOG_PRODUCT_SELECT should exist in lib/catalog-query.ts');
    assert.equal(selectMatch[0].includes('imagenes'), false);
    assert.equal(selectMatch[0].includes('dimensiones'), false);
  });
});
