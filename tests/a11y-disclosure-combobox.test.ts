import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import SkipLink from '../components/SkipLink';

const root = path.resolve(process.cwd());

describe('SkipLink and #main-content landmarks (WCAG 2.4.1)', () => {
  it('renders SkipLink targeting #main-content with Spanish accessible label', () => {
    const html = renderToStaticMarkup(React.createElement(SkipLink));
    assert.match(html, /<a[^>]*href="#main-content"[^>]*>Saltar al contenido principal<\/a>/);
    assert.equal(html.includes('sr-only'), true, 'SkipLink should be visually hidden until focused');
    assert.equal(html.includes('focus:not-sr-only'), true, 'SkipLink must become visible on focus');
  });

  it('renders SkipLink as the first focusable element inside body in app/layout.tsx', () => {
    const layoutSource = fs.readFileSync(path.join(root, 'app/layout.tsx'), 'utf8');
    const bodyIdx = layoutSource.indexOf('<body');
    const skipIdx = layoutSource.indexOf('<SkipLink />');
    const cartIdx = layoutSource.indexOf('<CartProvider>');
    assert.ok(bodyIdx > -1, 'layout must render body');
    assert.ok(skipIdx > bodyIdx && skipIdx < cartIdx, 'SkipLink must appear immediately inside body before CartProvider');
  });

  it('adds id="main-content" and tabIndex={-1} to all storefront <main> landmarks', () => {
    const mainFiles = [
      'components/StoreShell.tsx',
      'app/productos/[slug]/ProductDetailShell.tsx',
      'app/catalogo/CatalogShell.tsx',
      'components/OccasionLanding.tsx',
      'app/nosotros/page.tsx',
      'app/personalizadas/page.tsx',
      'app/recordatorios/page.tsx',
      'app/legal/layout.tsx',
      'app/links/page.tsx',
      'app/envio-express/page.tsx',
      'app/preguntas-frecuentes/page.tsx',
      'app/checkout/page.tsx',
      'app/checkout/confirmation/page.tsx',
      'app/not-found.tsx',
    ];

    for (const relPath of mainFiles) {
      const source = fs.readFileSync(path.join(root, relPath), 'utf8');
      assert.match(
        source,
        /<main[\s\S]*?id="main-content"[\s\S]*?tabIndex=\{-1\}/,
        `${relPath} <main> must have id="main-content" and tabIndex={-1}`
      );
    }
  });
});

describe('Header desktop disclosure navigation (WCAG 2.1.1 & 4.1.2)', () => {
  const headerSource = fs.readFileSync(path.join(root, 'components/Header.tsx'), 'utf8');

  it('removes invalid role="menu" and role="menuitem" markup from desktop navigation', () => {
    assert.equal(headerSource.includes('role="menu"'), false, 'Header must not use role="menu"');
    assert.equal(headerSource.includes('role="menuitem"'), false, 'Header must not use role="menuitem"');
    assert.equal(headerSource.includes('role="button"'), false, 'Header must use native <button>, not div role="button"');
  });

  it('uses native disclosure buttons with aria-expanded, aria-controls, and keyboard handlers for Catalogo and Velas', () => {
    assert.match(headerSource, /id="catalog-disclosure-button"/);
    assert.match(headerSource, /aria-controls="catalog-disclosure-panel"/);
    assert.match(headerSource, /aria-expanded=\{catalogDropdownOpen\}/);
    assert.match(headerSource, /id="velas-disclosure-button"/);
    assert.match(headerSource, /aria-controls="velas-disclosure-panel"/);
    assert.match(headerSource, /aria-expanded=\{velasFlyoutOpen\}/);
    assert.match(headerSource, /velasToggleRef\.current\?\.focus\(\)/);
    assert.match(headerSource, /catalogToggleRef\.current\?\.focus\(\)/);
    assert.equal(
      headerSource.includes('group-focus-within:visible'),
      false,
      'Catalogo visibility must be synchronized with React state, not CSS group-focus-within'
    );
    assert.equal(
      headerSource.includes('group-focus-within/sub:visible'),
      false,
      'Velas flyout visibility must be synchronized with React state, not CSS group-focus-within'
    );
  });
});

describe('AromaDropdownSelector WAI-ARIA 1.2 combobox disclosure (WCAG 2.1.1 & 4.1.2)', () => {
  const source = fs.readFileSync(path.join(root, 'components/AromaDropdownSelector.tsx'), 'utf8');

  it('places combobox input, clear button, family filter chips, and live status outside role="listbox"', () => {
    const comboboxIdx = source.indexOf('role="combobox"');
    const clearBtnIdx = source.indexOf('aria-label="Limpiar búsqueda"');
    const pressedIdx = source.indexOf('aria-pressed={activeFamily === \'all\'}');
    const liveIdx = source.indexOf('aria-live="polite"');
    const listboxMatch = source.match(/<div\s+id=\{listboxId\}\s+role="listbox"/);
    assert.ok(listboxMatch && listboxMatch.index !== undefined, 'must render role="listbox" container');
    const listboxIdx = listboxMatch.index;
    const optionIdx = source.indexOf('role="option"', listboxIdx);

    assert.ok(comboboxIdx > -1, 'must render role="combobox" search input');
    assert.ok(clearBtnIdx > -1, 'must label clear button with "Limpiar búsqueda"');
    assert.ok(pressedIdx > -1, 'must expose aria-pressed on family filter buttons');
    assert.ok(liveIdx > -1, 'must include polite aria-live result count region');
    assert.ok(comboboxIdx < listboxIdx, 'combobox input must be outside and before role="listbox"');
    assert.ok(clearBtnIdx < listboxIdx, 'clear button must be outside role="listbox"');
    assert.ok(pressedIdx < listboxIdx, 'family filter buttons must be outside role="listbox"');
    assert.ok(liveIdx < listboxIdx, 'aria-live region must be outside role="listbox"');
    assert.ok(optionIdx > listboxIdx, 'role="option" buttons must be inside role="listbox"');
  });

  it('implements ArrowDown, ArrowUp, Home, End, Enter, Escape, aria-activedescendant, and scrollIntoView', () => {
    assert.equal(source.includes('aria-label="Buscar aroma"'), true);
    assert.equal(source.includes('aria-activedescendant={activeOptionId}'), true);
    assert.equal(source.includes("event.key === 'ArrowDown'"), true);
    assert.equal(source.includes("event.key === 'ArrowUp'"), true);
    assert.equal(source.includes("event.key === 'Home'"), true);
    assert.equal(source.includes("event.key === 'End'"), true);
    assert.equal(source.includes("event.key === 'Enter'"), true);
    assert.equal(source.includes("event.key === 'Escape'"), true);
    assert.equal(source.includes("scrollIntoView({ block: 'nearest' })"), true);
  });
});

describe('Global focus-visible tokens and control focus indicators (WCAG 2.4.7)', () => {
  it('defines a global two-color :focus-visible rule in app/globals.css', () => {
    const css = fs.readFileSync(path.join(root, 'app/globals.css'), 'utf8');
    assert.match(css, /:focus-visible\s*\{/);
    assert.equal(css.includes('var(--brand-gold)'), true);
    assert.equal(css.includes('outline-offset: 2px'), true);
  });

  it('replaces bare focus:outline-none on carousel arrows and variation thumbnails with focus-visible rings', () => {
    const carouselSource = fs.readFileSync(path.join(root, 'components/HomeTypeCarousels.tsx'), 'utf8');
    const detailSource = fs.readFileSync(path.join(root, 'app/productos/[slug]/ProductDetailShell.tsx'), 'utf8');

    const ringClass = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2';
    assert.equal(carouselSource.split(ringClass).length - 1 >= 2, true, 'Both carousel arrows must have focus-visible ring');
    assert.equal(detailSource.split(ringClass).length - 1 >= 2, true, 'Base and variation thumbnail buttons must have focus-visible ring');
  });
});
