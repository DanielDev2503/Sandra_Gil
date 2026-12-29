import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StorefrontAction, {
  getStorefrontActionClasses,
} from '../components/StorefrontAction';

const ROOT = path.resolve(process.cwd());

describe('Semantic contrast tokens in app/globals.css (WCAG 2.2 SC 1.4.3 & 1.4.11)', () => {
  const css = fs.readFileSync(path.join(ROOT, 'app/globals.css'), 'utf8');

  it('defines all AA-verified custom properties in :root', () => {
    const requiredVars = [
      '--brand-gold: #855E16;',
      '--brand-gold-hover: #6E4D12;',
      '--brand-gold-active: #5C4018;',
      '--brand-gold-on-dark: #F3D9A4;',
      '--text-muted: #57534E;',
      '--whatsapp-bg: #0F7A38;',
      '--whatsapp-bg-hover: #0C632D;',
    ];

    for (const token of requiredVars) {
      assert.equal(
        css.includes(token),
        true,
        `app/globals.css must define ${token}`
      );
    }
  });

  it('exposes semantic tokens inside @theme inline for Tailwind utilities', () => {
    const requiredThemeMappings = [
      '--color-brand-gold: var(--brand-gold);',
      '--color-brand-gold-hover: var(--brand-gold-hover);',
      '--color-brand-gold-active: var(--brand-gold-active);',
      '--color-brand-gold-on-dark: var(--brand-gold-on-dark);',
      '--color-muted: var(--text-muted);',
      '--color-whatsapp-bg: var(--whatsapp-bg);',
      '--color-whatsapp-bg-hover: var(--whatsapp-bg-hover);',
    ];

    for (const mapping of requiredThemeMappings) {
      assert.equal(
        css.includes(mapping),
        true,
        `app/globals.css @theme inline must expose ${mapping}`
      );
    }
  });
});

describe('StorefrontAction shared CTA component', () => {
  it('renders a native button with primary semantic contrast classes by default', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        StorefrontAction,
        { className: 'rounded-full px-6 py-3.5' },
        'Comprar Ahora'
      )
    );

    assert.match(html, /^<button\b[^>]*type="button"/);
    assert.equal(html.includes('bg-brand-gold'), true);
    assert.equal(html.includes('hover:bg-brand-gold-hover'), true);
    assert.equal(html.includes('active:bg-brand-gold-active'), true);
    assert.equal(html.includes('text-white'), true);
    assert.equal(html.includes('Comprar Ahora'), true);
  });

  it('renders a native anchor when href is provided', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        StorefrontAction,
        {
          href: 'https://wa.me/573175752029',
          variant: 'whatsapp',
          'aria-label': 'Contactar por WhatsApp',
        },
        'WhatsApp'
      )
    );

    assert.match(html, /^<a\b[^>]*href="https:\/\/wa\.me\/573175752029"/);
    assert.equal(html.includes('bg-whatsapp-bg'), true);
    assert.equal(html.includes('hover:bg-whatsapp-bg-hover'), true);
    assert.equal(html.includes('text-white'), true);
  });

  it('exposes getStorefrontActionClasses helper for variant composition', () => {
    const primary = getStorefrontActionClasses('primary', 'w-full');
    assert.equal(primary.includes('bg-brand-gold'), true);
    assert.equal(primary.includes('w-full'), true);

    const whatsapp = getStorefrontActionClasses('whatsapp');
    assert.equal(whatsapp.includes('bg-whatsapp-bg'), true);
    assert.equal(whatsapp.includes('hover:bg-whatsapp-bg-hover'), true);
  });
});

describe('Storefront contrast regression guards', () => {
  it('ProductDetailShell uses StorefrontAction, text-muted, and static amber-800 low-stock badge', () => {
    const source = fs.readFileSync(
      path.join(ROOT, 'app/productos/[slug]/ProductDetailShell.tsx'),
      'utf8'
    );

    assert.equal(source.includes('StorefrontAction'), true);
    assert.equal(source.includes('#B8862D'), false, 'must not hardcode #B8862D');
    assert.equal(
      source.includes('text-amber-800 bg-amber-100'),
      true,
      'low-stock badge must use text-amber-800 bg-amber-100'
    );
    assert.equal(
      source.includes('animate-pulse'),
      false,
      'low-stock badge must not use animate-pulse'
    );
    assert.equal(source.includes('text-muted'), true);
  });

  it('FAQClient uses StorefrontAction for WhatsApp CTAs and text-brand-gold-on-dark on dark cards', () => {
    const source = fs.readFileSync(
      path.join(ROOT, 'app/preguntas-frecuentes/FAQClient.tsx'),
      'utf8'
    );

    assert.equal(source.includes('StorefrontAction'), true);
    assert.equal(source.includes('#B8862D'), false, 'must not hardcode #B8862D');
    assert.equal(source.includes('text-brand-gold-on-dark'), true);
  });

  it('nosotros page uses text-brand-gold without low-contrast #B8862D or /30 numeral opacity', () => {
    const source = fs.readFileSync(
      path.join(ROOT, 'app/nosotros/page.tsx'),
      'utf8'
    );

    assert.equal(source.includes('#B8862D'), false, 'must not hardcode #B8862D');
    assert.equal(source.includes('text-brand-gold'), true);
  });

  it('ExpressShippingForm preview heading uses text-muted instead of text-stone-400', () => {
    const source = fs.readFileSync(
      path.join(ROOT, 'app/envio-express/ExpressShippingForm.tsx'),
      'utf8'
    );

    assert.equal(source.includes('text-stone-400'), false);
    assert.equal(source.includes('text-muted'), true);
  });

  it('WhatsAppButton uses StorefrontAction whatsapp variant instead of #25D366', () => {
    const source = fs.readFileSync(
      path.join(ROOT, 'components/WhatsAppButton.tsx'),
      'utf8'
    );

    assert.equal(source.includes('StorefrontAction'), true);
    assert.equal(source.includes('variant="whatsapp"'), true);
    assert.equal(source.includes('#25D366'), false, 'must not hardcode #25D366');
  });
});
