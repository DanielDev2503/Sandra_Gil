import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { isNavLinkActive } from '../lib/nav-matching';
import AccordionItem from '../components/ui/AccordionItem';
import { metadata as checkoutMetadata } from '../app/checkout/layout';

const root = path.resolve(process.cwd());

describe('Checkout and confirmation route metadata (WCAG 2.4.2)', () => {
  it('exports static title metadata from app/checkout/layout.tsx as a Server Component', () => {
    const layoutSource = fs.readFileSync(path.join(root, 'app/checkout/layout.tsx'), 'utf8');
    assert.equal(layoutSource.includes("'use client'"), false, 'app/checkout/layout.tsx must stay a Server Component');
    assert.equal(checkoutMetadata.title, 'Finalizar Compra');
  });

  it('exports generateMetadata from app/checkout/confirmation/page.tsx with confirmation title', () => {
    const confirmationSource = fs.readFileSync(
      path.join(root, 'app/checkout/confirmation/page.tsx'),
      'utf8'
    );
    assert.match(confirmationSource, /export\s+async\s+function\s+generateMetadata/);
    assert.match(confirmationSource, /absolute:\s*['"]Confirmación de Pedido \| Sandra Gil Velas['"]/);
  });
});

describe('NavLink route matching helper and landmark labels (WCAG 1.3.1)', () => {
  it('matches root strictly and matches section routes by exact path or segment boundary', () => {
    assert.equal(isNavLinkActive('/', '/'), true);
    assert.equal(isNavLinkActive('/catalogo', '/'), false);
    assert.equal(isNavLinkActive('/catalogo', '/catalogo'), true);
    assert.equal(isNavLinkActive('/catalogo/velas-esculpidas', '/catalogo'), true);
    assert.equal(isNavLinkActive('/catalogo/velas-esculpidas', '/catalogo', true), false);
    assert.equal(isNavLinkActive('/catalogo-especial', '/catalogo'), false);
    assert.equal(
      isNavLinkActive('/legal/politica-de-cookies', '/legal/politica-de-cookies'),
      true
    );
    assert.equal(
      isNavLinkActive('/legal/politica-de-cookies/', '/legal/politica-de-cookies'),
      true
    );
    assert.equal(isNavLinkActive(null, '/catalogo'), false);
  });

  it('sets aria-current="page" via NavLink and labels desktop, mobile, and legal nav landmarks', () => {
    const navLinkSource = fs.readFileSync(path.join(root, 'components/NavLink.tsx'), 'utf8');
    assert.match(navLinkSource, /aria-current=\{isActive \? 'page' : undefined\}/);

    const headerSource = fs.readFileSync(path.join(root, 'components/Header.tsx'), 'utf8');
    assert.equal(headerSource.includes('aria-label="Navegación principal"'), true);
    assert.equal(headerSource.includes('aria-label="Navegación móvil"'), true);
    assert.equal(headerSource.includes('<NavLink'), true);

    const legalLayoutSource = fs.readFileSync(path.join(root, 'app/legal/layout.tsx'), 'utf8');
    assert.equal(legalLayoutSource.includes("'use client'"), false, 'app/legal/layout.tsx must stay a Server Component');
    assert.equal(legalLayoutSource.includes('aria-label="Documentos legales"'), true);
    assert.equal(legalLayoutSource.includes('<NavLink'), true);
  });
});

describe('AccordionItem primitive and FAQ heading structure (WCAG 1.3.1)', () => {
  it('renders <button type="button" aria-expanded ...> inside <h3> without headings inside <button>', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        AccordionItem,
        {
          id: 'envio-bogota',
          eyebrow: 'Envíos',
          title: '¿Cuánto cuesta el envío en Bogotá?',
          isOpen: true,
          onToggle: () => {},
        },
        React.createElement('p', null, 'Envío gratis en Bogotá y Sabana.')
      )
    );

    assert.match(
      html,
      /<h3[^>]*><button[^>]*type="button"[^>]*aria-expanded="true"[^>]*aria-controls="accordion-panel-envio-bogota"[^>]*>/
    );
    const buttonMatch = html.match(/<button[\s\S]*?<\/button>/);
    assert.ok(buttonMatch, 'AccordionItem must render a button');
    assert.equal(
      /<h[1-6]\b/.test(buttonMatch[0]),
      false,
      'AccordionItem must never nest heading tags inside <button>'
    );
    assert.match(
      html,
      /id="accordion-panel-envio-bogota"[^>]*role="region"[^>]*aria-labelledby="accordion-trigger-envio-bogota"/
    );
  });

  it('consolidates FAQClient to a single h1, section h2, AccordionItem h3s, and h2 sidebar/empty headings', () => {
    const faqSource = fs.readFileSync(
      path.join(root, 'app/preguntas-frecuentes/FAQClient.tsx'),
      'utf8'
    );
    const h1Matches = faqSource.match(/<h1\b/g) ?? [];
    assert.equal(h1Matches.length, 1, 'FAQClient must render exactly one <h1>');
    assert.equal(faqSource.includes('<AccordionItem'), true);
    assert.equal(faqSource.includes('headingLevel="h3"'), true);
    assert.equal(/<h[34]\b/.test(faqSource), false, 'FAQClient should not skip to h3/h4 outside AccordionItem');
  });
});

describe('Normalized heading hierarchies across checkout, legal, and cart drawer (WCAG 1.3.1)', () => {
  it('renders h1 -> h2 -> h3 on app/checkout/page.tsx without h4', () => {
    const source = fs.readFileSync(path.join(root, 'app/checkout/page.tsx'), 'utf8');
    assert.equal((source.match(/<h1\b/g) ?? []).length, 1);
    assert.equal((source.match(/<h2\b/g) ?? []).length, 2);
    assert.equal((source.match(/<h3\b/g) ?? []).length, 1);
    assert.equal((source.match(/<h4\b/g) ?? []).length, 0);
  });

  it('renders conditional h1 status banners and h2 sections on app/checkout/confirmation/page.tsx', () => {
    const source = fs.readFileSync(path.join(root, 'app/checkout/confirmation/page.tsx'), 'utf8');
    assert.equal((source.match(/<h1\b/g) ?? []).length, 3, 'Three mutually exclusive status banners render as h1');
    assert.equal((source.match(/<h2\b/g) ?? []).length, 3, 'Three section headings render as h2');
    assert.equal((source.match(/<h3\b/g) ?? []).length, 0);
  });

  it('demotes politica-de-devoluciones headings beneath layout h1 (no h1 in page)', () => {
    const source = fs.readFileSync(
      path.join(root, 'app/legal/politica-de-devoluciones/page.tsx'),
      'utf8'
    );
    assert.equal((source.match(/<h1\b/g) ?? []).length, 0, 'must not render duplicate h1 beneath legal layout h1');
    assert.equal((source.match(/<h2\b/g) ?? []).length, 1);
    assert.equal((source.match(/<h3\b/g) ?? []).length, 10);
    assert.equal((source.match(/<h4\b/g) ?? []).length, 3);
  });

  it('uses h3 for cart items under h2 dialog title in CartDrawer.tsx', () => {
    const source = fs.readFileSync(path.join(root, 'components/CartDrawer.tsx'), 'utf8');
    assert.equal((source.match(/<h2\b/g) ?? []).length, 1);
    assert.equal((source.match(/<h3\b/g) ?? []).length, 1);
    assert.equal((source.match(/<h4\b/g) ?? []).length, 0);
  });
});

describe('Cookie table semantics and related product card links (WCAG 1.3.1 & 2.4.4)', () => {
  it('includes captions and scope="col" on all 6 th elements in politica-de-cookies', () => {
    const source = fs.readFileSync(
      path.join(root, 'app/legal/politica-de-cookies/page.tsx'),
      'utf8'
    );
    assert.equal((source.match(/<caption\b/g) ?? []).length, 2);
    assert.equal((source.match(/<th\s+scope="col"/g) ?? []).length, 6);
  });

  it('renders a single stretched title link and aria-hidden "Ver más →" cue on related product cards', () => {
    const source = fs.readFileSync(
      path.join(root, 'app/productos/[slug]/ProductDetailShell.tsx'),
      'utf8'
    );
    const relatedIdx = source.indexOf('/* Related Products Section */');
    assert.ok(relatedIdx > -1, 'Related Products Section must exist');
    const relatedSection = source.slice(relatedIdx, source.indexOf('</section>', relatedIdx));

    assert.equal((relatedSection.match(/<Link\b/g) ?? []).length, 1, 'Each related product card must render only one Link');
    assert.equal(relatedSection.includes('after:absolute after:inset-0'), true);
    assert.match(relatedSection, /<span[\s\S]*?aria-hidden="true"[\s\S]*?>\s*Ver más →\s*<\/span>/);
  });
});
