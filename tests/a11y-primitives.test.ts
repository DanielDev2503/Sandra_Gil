import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import WhatsAppQuoteLink from '../components/WhatsAppQuoteLink';
import AromaDropdownSelector from '../components/AromaDropdownSelector';
import { AROMAS } from '../lib/aromas';

describe('WhatsAppQuoteLink accessible name derivation (WCAG 2.5.3 & 2.4.4)', () => {
  it('renders visible label followed by sr-only product context without aria-label override', () => {
    const html = renderToStaticMarkup(
      React.createElement(WhatsAppQuoteLink, {
        href: 'https://wa.me/573175752029?text=hola',
        label: 'Cotizar por WhatsApp',
        productName: 'Ángel Querubín Alado Dorado',
        className: 'btn',
      })
    );

    assert.equal(html.includes('aria-label='), false, 'must not override DOM text with aria-label');
    assert.match(html, /<svg[^>]*aria-hidden="true"/, 'MessageCircle icon must be aria-hidden');
    assert.match(
      html,
      /<span[^>]*>Cotizar por WhatsApp<\/span><span class="sr-only"> para Ángel Querubín Alado Dorado<\/span>/,
      'accessible name must start with exact visible label followed by sr-only product context'
    );
  });

  it('supports compact labels ("Cotizar" and "Cotiza por WhatsApp")', () => {
    const compactHtml = renderToStaticMarkup(
      React.createElement(WhatsAppQuoteLink, {
        href: 'https://wa.me/573175752029',
        label: 'Cotizar',
        productName: 'Vela Flor de Loto',
      })
    );
    assert.equal(compactHtml.includes('aria-label='), false);
    assert.match(
      compactHtml,
      /<span[^>]*>Cotizar<\/span><span class="sr-only"> para Vela Flor de Loto<\/span>/
    );

    const carouselHtml = renderToStaticMarkup(
      React.createElement(WhatsAppQuoteLink, {
        href: 'https://wa.me/573175752029',
        label: 'Cotiza por WhatsApp',
        productName: 'Vela Oso Polar',
      })
    );
    assert.equal(carouselHtml.includes('aria-label='), false);
    assert.match(
      carouselHtml,
      /<span[^>]*>Cotiza por WhatsApp<\/span><span class="sr-only"> para Vela Oso Polar<\/span>/
    );
  });
});

describe('AromaDropdownSelector accessible name and unique IDs (WCAG 2.5.3 & 4.1.2)', () => {
  it('computes trigger button name from visible DOM text and links external prompt via aria-describedby', () => {
    const html = renderToStaticMarkup(
      React.createElement(AromaDropdownSelector, {
        aromas: [...AROMAS.slice(0, 5)],
        selectedAroma: AROMAS[0],
        onSelectAroma: () => {},
      })
    );

    // Label has a dynamically generated useId() id (not static "aroma-dropdown-label")
    assert.equal(html.includes('id="aroma-dropdown-label"'), false);
    const labelMatch = html.match(/<label id="([^"]+)"/);
    assert.ok(labelMatch, 'external label must have an id');
    const labelId = labelMatch[1];

    // Trigger button must NOT use aria-labelledby, and MUST link external prompt via aria-describedby
    const buttonMatch = html.match(/<button[^>]*aria-haspopup="listbox"[^>]*>/);
    assert.ok(buttonMatch, 'trigger button must exist');
    const buttonTag = buttonMatch[0];
    assert.equal(
      buttonTag.includes('aria-labelledby='),
      false,
      'trigger button must not override visible text with aria-labelledby'
    );
    assert.equal(
      buttonTag.includes(`aria-describedby="${labelId}"`),
      true,
      'trigger button must reference external label via aria-describedby'
    );

    // All decorative SVGs rendered in closed state (Wind, Droplets, ChevronDown) must be aria-hidden
    const svgMatches = html.match(/<svg[^>]*>/g) ?? [];
    assert.equal(svgMatches.length, 3, 'expected Wind, Droplets, and ChevronDown SVGs');
    for (const svgTag of svgMatches) {
      assert.equal(svgTag.includes('aria-hidden="true"'), true, `SVG missing aria-hidden: ${svgTag}`);
    }
  });

  it('generates unique label IDs across multiple instances', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(AromaDropdownSelector, {
          aromas: [...AROMAS.slice(0, 3)],
          selectedAroma: AROMAS[0],
          onSelectAroma: () => {},
        }),
        React.createElement(AromaDropdownSelector, {
          aromas: [...AROMAS.slice(0, 3)],
          selectedAroma: AROMAS[1],
          onSelectAroma: () => {},
        })
      )
    );

    const ids = [...html.matchAll(/<label id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(ids.length, 2);
    assert.notEqual(ids[0], ids[1], 'multiple AromaDropdownSelector instances must have distinct IDs');
  });
});

describe('Shared card media & quote link adoption regression guards', () => {
  const root = path.resolve(process.cwd());

  it('ProductCardMedia keeps badge and overlay siblings outside Link with pointer-events-none', () => {
    const source = fs.readFileSync(path.join(root, 'components/ProductCardMedia.tsx'), 'utf8');
    const linkEnd = source.indexOf('</Link>');
    const badgePos = source.indexOf('{badge &&');
    const overlayPos = source.indexOf('{overlay &&');

    assert.ok(linkEnd > -1, 'ProductCardMedia must render a Link');
    assert.ok(badgePos > linkEnd, 'badge must be rendered outside </Link>');
    assert.ok(overlayPos > linkEnd, 'overlay must be rendered outside </Link>');
    assert.equal(source.includes('pointer-events-none'), true);
  });

  it('PersonalizadasProductCard, HomeTypeCarousels, and ProductCatalog use shared primitives without mismatched WhatsApp aria-label', () => {
    const files = [
      'components/PersonalizadasProductCard.tsx',
      'components/HomeTypeCarousels.tsx',
      'components/ProductCatalog.tsx',
    ];

    for (const relPath of files) {
      const source = fs.readFileSync(path.join(root, relPath), 'utf8');
      assert.equal(source.includes('ProductCardMedia'), true, `${relPath} should use ProductCardMedia`);
      assert.equal(source.includes('WhatsAppQuoteLink'), true, `${relPath} should use WhatsAppQuoteLink`);
      assert.equal(
        source.includes('por WhatsApp`}'),
        false,
        `${relPath} must not set split WhatsApp aria-label`
      );
    }
  });
});
