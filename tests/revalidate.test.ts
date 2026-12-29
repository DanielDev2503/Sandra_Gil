import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  extractBearerToken,
  processRevalidationRequest,
  verifyRevalidationSecret,
  type RevalidationDependencies,
} from '../lib/revalidation';

const CONFIGURED_SECRET = 'a9f8e7d6c5b4a39281706f5e4d3c2b1a0f9e8d7c6b5a4938271605f4e3d2c1b0'; // gitleaks:allow
const LEGACY_FALLBACK_SECRET = 'sandra_gil_cache_token_2026';

function createMockDeps(secret?: string): {
  deps: RevalidationDependencies;
  revalidatedPaths: Array<{ path: string; type?: 'layout' | 'page' }>;
  revalidatedTags: Array<{ tag: string; profile: string }>;
} {
  const revalidatedPaths: Array<{ path: string; type?: 'layout' | 'page' }> = [];
  const revalidatedTags: Array<{ tag: string; profile: string }> = [];

  const deps: RevalidationDependencies = {
    revalidatePath: (originalPath, type) => {
      revalidatedPaths.push({ path: originalPath, type });
    },
    revalidateTag: (tag, profile) => {
      revalidatedTags.push({ tag, profile });
    },
    env: {
      REVALIDATION_SECRET: secret,
    },
  };

  return { deps, revalidatedPaths, revalidatedTags };
}

describe('extractBearerToken & verifyRevalidationSecret', () => {
  it('extracts token only from valid Authorization: Bearer headers', () => {
    assert.equal(extractBearerToken(`Bearer ${CONFIGURED_SECRET}`), CONFIGURED_SECRET);
    assert.equal(extractBearerToken(`bearer ${CONFIGURED_SECRET}`), CONFIGURED_SECRET);
    assert.equal(extractBearerToken(`Bearer   ${CONFIGURED_SECRET}  `), CONFIGURED_SECRET);
    assert.equal(extractBearerToken(null), null);
    assert.equal(extractBearerToken(''), null);
    assert.equal(extractBearerToken('Bearer '), null);
    assert.equal(extractBearerToken('Bearer    '), null);
    assert.equal(extractBearerToken(`Basic ${CONFIGURED_SECRET}`), null);
    assert.equal(extractBearerToken(CONFIGURED_SECRET), null);
  });

  it('compares secrets in constant time and handles different lengths safely', () => {
    assert.equal(verifyRevalidationSecret(CONFIGURED_SECRET, CONFIGURED_SECRET), true);
    assert.equal(verifyRevalidationSecret('short', CONFIGURED_SECRET), false);
    assert.equal(verifyRevalidationSecret(`${CONFIGURED_SECRET}x`, CONFIGURED_SECRET), false);
    assert.equal(verifyRevalidationSecret(null, CONFIGURED_SECRET), false);
    assert.equal(verifyRevalidationSecret('', CONFIGURED_SECRET), false);
    assert.equal(verifyRevalidationSecret(CONFIGURED_SECRET, ''), false);
  });
});

describe('/api/revalidate route security contract', () => {
  it('app/api/revalidate/route.ts does not export GET and has no hardcoded fallback secret', () => {
    const routePath = path.resolve(process.cwd(), 'app/api/revalidate/route.ts');
    const source = fs.readFileSync(routePath, 'utf8');

    assert.match(source, /export\s+async\s+function\s+POST\b/);
    assert.doesNotMatch(source, /export\s+(async\s+)?function\s+GET\b/);
    assert.doesNotMatch(source, /export\s+const\s+GET\b/);
    assert.doesNotMatch(source, new RegExp(LEGACY_FALLBACK_SECRET));
  });

  it('fails closed with HTTP 503 when REVALIDATION_SECRET is unset or whitespace-only', async () => {
    for (const unsetSecret of [undefined, '', '   ']) {
      const { deps, revalidatedPaths, revalidatedTags } = createMockDeps(unsetSecret);

      const req = new Request(
        `http://127.0.0.1:3000/api/revalidate?secret=${LEGACY_FALLBACK_SECRET}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${LEGACY_FALLBACK_SECRET}`,
          },
          body: JSON.stringify({ secret: LEGACY_FALLBACK_SECRET, path: '/' }),
        }
      );

      const res = await processRevalidationRequest(req, deps);
      assert.equal(res.status, 503);
      assert.equal(revalidatedPaths.length, 0);
      assert.equal(revalidatedTags.length, 0);
    }
  });

  it('rejects secret provided only in URL query string with HTTP 401', async () => {
    const { deps, revalidatedPaths, revalidatedTags } = createMockDeps(CONFIGURED_SECRET);

    const req = new Request(
      `http://127.0.0.1:3000/api/revalidate?secret=${encodeURIComponent(CONFIGURED_SECRET)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: '/catalogo' }),
      }
    );

    const res = await processRevalidationRequest(req, deps);
    assert.equal(res.status, 401);
    assert.equal(revalidatedPaths.length, 0);
    assert.equal(revalidatedTags.length, 0);
  });

  it('rejects secret provided only in JSON body with HTTP 401', async () => {
    const { deps, revalidatedPaths, revalidatedTags } = createMockDeps(CONFIGURED_SECRET);

    const req = new Request('http://127.0.0.1:3000/api/revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: CONFIGURED_SECRET, path: '/catalogo' }),
    });

    const res = await processRevalidationRequest(req, deps);
    assert.equal(res.status, 401);
    assert.equal(revalidatedPaths.length, 0);
    assert.equal(revalidatedTags.length, 0);
  });

  it('rejects wrong or missing Authorization: Bearer token with HTTP 401', async () => {
    const { deps, revalidatedPaths, revalidatedTags } = createMockDeps(CONFIGURED_SECRET);

    const badHeaders: Array<Record<string, string>> = [
      {},
      { Authorization: `Bearer ${LEGACY_FALLBACK_SECRET}` },
      { Authorization: `Basic ${CONFIGURED_SECRET}` },
      { Authorization: 'Bearer ' },
      { Authorization: `Bearer ${CONFIGURED_SECRET.slice(0, -1)}f` },
    ];

    for (const headers of badHeaders) {
      const req = new Request('http://127.0.0.1:3000/api/revalidate', {
        method: 'POST',
        headers,
      });

      const res = await processRevalidationRequest(req, deps);
      assert.equal(res.status, 401);
    }

    assert.equal(revalidatedPaths.length, 0);
    assert.equal(revalidatedTags.length, 0);
  });

  it('accepts matching Authorization: Bearer header and revalidates paths, slug, and tag', async () => {
    const { deps, revalidatedPaths, revalidatedTags } = createMockDeps(CONFIGURED_SECRET);

    const req = new Request('http://127.0.0.1:3000/api/revalidate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${CONFIGURED_SECRET}`,
      },
      body: JSON.stringify({
        path: '/recordatorios',
        slug: 'vela-lavanda',
        tag: 'productos',
      }),
    });

    const res = await processRevalidationRequest(req, deps);
    assert.equal(res.status, 200);
    assert.equal(res.body.revalidated, true);
    assert.deepEqual(
      revalidatedPaths,
      [
        { path: '/', type: 'layout' },
        { path: '/', type: 'page' },
        { path: '/catalogo', type: 'page' },
        { path: '/catalogo/[categoria]', type: 'page' },
        { path: '/personalizadas', type: 'page' },
        { path: '/recordatorios', type: 'page' },
        { path: '/preguntas-frecuentes', type: 'page' },
        { path: '/productos/vela-lavanda', type: 'page' },
      ]
    );
    assert.deepEqual(revalidatedTags, [{ tag: 'productos', profile: 'layout' }]);
  });

  it('revalidates /catalogo/[categoria] (page) and /recordatorios (page) even when no custom path is passed', async () => {
    const { deps, revalidatedPaths } = createMockDeps(CONFIGURED_SECRET);

    const req = new Request('http://127.0.0.1:3000/api/revalidate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${CONFIGURED_SECRET}`,
      },
      body: JSON.stringify({ path: '/regalos-corporativos' }),
    });

    const res = await processRevalidationRequest(req, deps);
    assert.equal(res.status, 200);
    assert.deepEqual(revalidatedPaths, [
      { path: '/', type: 'layout' },
      { path: '/', type: 'page' },
      { path: '/catalogo', type: 'page' },
      { path: '/catalogo/[categoria]', type: 'page' },
      { path: '/personalizadas', type: 'page' },
      { path: '/recordatorios', type: 'page' },
      { path: '/preguntas-frecuentes', type: 'page' },
      { path: '/regalos-corporativos', type: undefined },
    ]);
  });
});
