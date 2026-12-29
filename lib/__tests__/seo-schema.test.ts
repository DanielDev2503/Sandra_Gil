import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildProductJsonLd, safeJsonLdStringify } from '@/lib/seo-schema';

const CLOSING_SCRIPT_MARKER =
  '</script><div data-audit-marker="jsonld-breakout"></div>';

describe('safeJsonLdStringify', () => {
  it('escapes <, >, &, U+2028, and U+2029 while preserving valid JSON round-trip', () => {
    const payload = {
      text: `A < B > C & D\u2028E\u2029${CLOSING_SCRIPT_MARKER}`,
    };

    const serialized = safeJsonLdStringify(payload);

    assert.equal(serialized.includes('<'), false);
    assert.equal(serialized.includes('>'), false);
    assert.equal(serialized.includes('&'), false);
    assert.equal(serialized.includes('\u2028'), false);
    assert.equal(serialized.includes('\u2029'), false);

    assert.equal(serialized.includes('\\u003c/script\\u003e'), true);
    assert.equal(serialized.includes('\\u0026'), true);
    assert.equal(serialized.includes('\\u2028'), true);
    assert.equal(serialized.includes('\\u2029'), true);

    assert.deepEqual(JSON.parse(serialized), payload);
  });

  it('handles null, undefined, and already-escaped strings cleanly', () => {
    assert.equal(safeJsonLdStringify(null), 'null');
    assert.equal(safeJsonLdStringify(undefined), '');

    const alreadyEscaped = { text: '\\u003c/script\\u003e' };
    const serialized = safeJsonLdStringify(alreadyEscaped);
    assert.equal(serialized.includes('<'), false);
    assert.deepEqual(JSON.parse(serialized), alreadyEscaped);
  });
});

describe('buildProductJsonLd with untrusted review text', () => {
  it('escapes closing script tag sequences in review autor and comentario', () => {
    const productJsonLd = {
      '@context': 'https://schema.org',
      ...buildProductJsonLd({
        id: '11111111-1111-4111-8111-111111111111',
        nombre: 'Vela Audit Test',
        slug: 'vela-audit-test',
        descripcion: 'Vela artesanal de cera de soya',
        precio: 45000,
        tipo: 'VELA_ENVASE',
        stock: 10,
        resenas: [
          {
            autor: `Audit Reviewer ${CLOSING_SCRIPT_MARKER}`,
            calificacion: 5,
            comentario: `Great candle ${CLOSING_SCRIPT_MARKER}`,
            creado_en: '2026-01-15T00:00:00.000Z',
          },
        ],
      }),
    };

    const serialized = safeJsonLdStringify(productJsonLd);

    assert.equal(serialized.includes('<'), false);
    assert.equal(serialized.includes(CLOSING_SCRIPT_MARKER), false);
    assert.equal(serialized.includes('\\u003c/script\\u003e'), true);

    const parsed = JSON.parse(serialized) as {
      review: Array<{ author: { name: string }; reviewBody: string }>;
    };
    assert.equal(parsed.review.length, 1);
    assert.equal(
      parsed.review[0].author.name,
      `Audit Reviewer ${CLOSING_SCRIPT_MARKER}`
    );
    assert.equal(
      parsed.review[0].reviewBody,
      `Great candle ${CLOSING_SCRIPT_MARKER}`
    );
  });
});
