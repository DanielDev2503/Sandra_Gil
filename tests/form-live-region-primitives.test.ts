import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import FormField, { type FormFieldProps } from '../components/ui/FormField';
import LiveRegion from '../components/ui/LiveRegion';
import DisclosureSection, { type DisclosureSectionProps } from '../components/ui/DisclosureSection';
import StarRatingGroup from '../components/ui/StarRatingGroup';

const ROOT = process.cwd();

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('FormField primitive (WCAG 1.3.1, 3.3.1, 3.3.2)', () => {
  it('links label htmlFor, required indicator, hint, and error alert via aria-invalid and aria-describedby', () => {
    const props: FormFieldProps = {
      id: 'nombre',
      label: 'Nombre Completo',
      required: true,
      hint: 'Tal como aparece en tu documento',
      error: 'El nombre es obligatorio',
      children: (fieldProps) =>
        React.createElement('input', {
          type: 'text',
          autoComplete: 'name',
          ...fieldProps,
        }),
    };
    const html = renderToStaticMarkup(React.createElement(FormField, props));

    assert.match(html, /<label for="nombre"[^>]*>/);
    assert.match(html, /<span aria-hidden="true"[^>]*>\*<\/span>/);
    assert.match(html, /<input[^>]*id="nombre"[^>]*required=""/);
    assert.match(html, /aria-invalid="true"/);
    assert.match(html, /aria-describedby="nombre-hint nombre-error"/);
    assert.match(html, /<p id="nombre-hint"[^>]*>Tal como aparece en tu documento<\/p>/);
    assert.match(html, /<p id="nombre-error" role="alert"[^>]*>El nombre es obligatorio<\/p>/);
  });

  it('omits aria-invalid and aria-describedby when no hint or error is provided, and generates unique useId() IDs', () => {
    const fieldA: FormFieldProps = {
      label: 'Campo A',
      children: (fieldProps) => React.createElement('input', { type: 'text', ...fieldProps }),
    };
    const fieldB: FormFieldProps = {
      label: 'Campo B',
      children: (fieldProps) => React.createElement('input', { type: 'text', ...fieldProps }),
    };
    const html = renderToStaticMarkup(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(FormField, fieldA),
        React.createElement(FormField, fieldB)
      )
    );

    assert.equal(html.includes('aria-invalid='), false);
    assert.equal(html.includes('aria-describedby='), false);
    const ids = [...html.matchAll(/<label for="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(ids.length, 2);
    assert.notEqual(ids[0], ids[1]);
  });
});

describe('LiveRegion primitive (WCAG 4.1.3)', () => {
  it('renders polite status container with aria-atomic="true" by default even when empty', () => {
    const html = renderToStaticMarkup(React.createElement(LiveRegion, null));
    assert.equal(html, '<div role="status" aria-live="polite" aria-atomic="true"></div>');
  });

  it('renders assertive alert container when role="alert" or politeness="assertive" is set', () => {
    const alertHtml = renderToStaticMarkup(
      React.createElement(LiveRegion, { role: 'alert' }, 'Error al procesar')
    );
    assert.equal(
      alertHtml,
      '<div role="alert" aria-live="assertive" aria-atomic="true">Error al procesar</div>'
    );

    const politeSpan = renderToStaticMarkup(
      React.createElement(LiveRegion, { as: 'span', srOnly: true }, 'Mostrando 12 piezas')
    );
    assert.equal(
      politeSpan,
      '<span role="status" aria-live="polite" aria-atomic="true" class="sr-only">Mostrando 12 piezas</span>'
    );
  });
});

describe('DisclosureSection primitive (WCAG 4.1.2)', () => {
  it('renders native button with aria-expanded, aria-controls matching panel id, and hidden attribute when closed', () => {
    const closedProps: DisclosureSectionProps = {
      title: 'Categoría',
      open: false,
      onToggle: () => {},
      children: React.createElement('p', null, 'Contenido'),
    };
    const closedHtml = renderToStaticMarkup(React.createElement(DisclosureSection, closedProps));

    const controlsMatch = closedHtml.match(/aria-controls="([^"]+)"/);
    assert.ok(controlsMatch, 'button must expose aria-controls');
    const panelId = controlsMatch[1];

    assert.match(closedHtml, /<button type="button" aria-expanded="false"/);
    assert.match(closedHtml, new RegExp(`<div id="${panelId}" hidden=""></div>`));
    assert.match(closedHtml, /<svg[^>]*aria-hidden="true"/);

    const openProps: DisclosureSectionProps = {
      title: 'Categoría',
      open: true,
      onToggle: () => {},
      children: React.createElement('p', null, 'Contenido'),
    };
    const openHtml = renderToStaticMarkup(React.createElement(DisclosureSection, openProps));
    assert.match(openHtml, /<button type="button" aria-expanded="true"/);
    assert.equal(openHtml.includes('hidden=""'), false);
    assert.match(openHtml, /Contenido/);
  });

  it('generates distinct panel IDs across multiple instances', () => {
    const sectionA: DisclosureSectionProps = {
      title: 'A',
      open: true,
      onToggle: () => {},
      children: 'Panel A',
    };
    const sectionB: DisclosureSectionProps = {
      title: 'B',
      open: true,
      onToggle: () => {},
      children: 'Panel B',
    };
    const html = renderToStaticMarkup(
      React.createElement(
        React.Fragment,
        null,
        React.createElement(DisclosureSection, sectionA),
        React.createElement(DisclosureSection, sectionB)
      )
    );
    const ids = [...html.matchAll(/aria-controls="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(ids.length, 2);
    assert.notEqual(ids[0], ids[1]);
  });
});

describe('StarRatingGroup primitive (WCAG 1.3.1, 3.3.2, 4.1.2)', () => {
  it('renders fieldset, legend, 5 sr-only native radio inputs with focus-within ring, checked state, and error alert', () => {
    const html = renderToStaticMarkup(
      React.createElement(StarRatingGroup, {
        legend: 'Calificación',
        value: 4,
        onChange: () => {},
        required: true,
        error: 'Selecciona una calificación de 1 a 5 estrellas.',
      })
    );

    assert.match(html, /<fieldset[^>]*aria-invalid="true"[^>]*aria-describedby="([^"]+)"/);
    const errorIdMatch = html.match(/aria-describedby="([^"]+)"/);
    assert.ok(errorIdMatch);
    assert.match(
      html,
      new RegExp(`<p id="${errorIdMatch[1]}" role="alert"[^>]*>Selecciona una calificación de 1 a 5 estrellas\\.</p>`)
    );
    assert.match(html, /<legend[^>]*>Calificación<span aria-hidden="true"[^>]*>\*<\/span><\/legend>/);

    const radios = html.match(/<input type="radio"[^>]*>/g) ?? [];
    assert.equal(radios.length, 5);
    const checkedRadio = radios.find((tag) => tag.includes('value="4"') && tag.includes('checked=""'));
    assert.ok(checkedRadio, '4-star radio input must be checked');
    assert.match(html, /focus-within:ring-2/);
    assert.match(html, /class="sr-only"/);
  });
});

describe('Storefront adoption regression guards', () => {
  it('app/checkout/page.tsx uses FormField, LiveRegion, noValidate, autoComplete tokens, focus management, and no alert()', () => {
    const source = readSource('app/checkout/page.tsx');

    assert.match(source, /import FormField from '@\/components\/ui\/FormField'/);
    assert.match(source, /import LiveRegion from '@\/components\/ui\/LiveRegion'/);
    assert.match(source, /<form onSubmit=\{handleSubmit\} noValidate/);

    // Required autoComplete tokens (WCAG 1.3.5)
    assert.match(source, /autoComplete="name"/);
    assert.match(source, /autoComplete="email"/);
    assert.match(source, /autoComplete="tel"/);
    assert.match(source, /autoComplete="address-level2"/);
    assert.match(source, /autoComplete="street-address"/);

    // No blocking window.alert / alert()
    assert.doesNotMatch(source, /\b(?:window\.)?alert\s*\(/);

    // Focuses first invalid field
    assert.match(source, /firstInvalidField/);
    assert.match(source, /\.focus\(\)/);

    // Polite shipping live region & assertive submit error live region
    assert.match(source, /<LiveRegion[\s\S]*politeness="polite"/);
    assert.match(source, /<LiveRegion[\s\S]*role="alert"/);
  });

  it('app/catalogo/CatalogShell.tsx uses DisclosureSection, LiveRegion, labeled search, accessible clear button, and descriptive chips', () => {
    const source = readSource('app/catalogo/CatalogShell.tsx');

    assert.match(source, /import DisclosureSection from '@\/components\/ui\/DisclosureSection'/);
    assert.match(source, /import LiveRegion from '@\/components\/ui\/LiveRegion'/);

    // Visually hidden search label & clear button
    assert.match(source, /<label htmlFor=\{searchInputId\} className="sr-only">/);
    assert.match(source, /aria-label="Limpiar búsqueda"/);

    // All 6 filter accordions migrated to DisclosureSection
    const disclosureMatches = source.match(/<DisclosureSection\b/g) ?? [];
    assert.equal(disclosureMatches.length, 6, 'all 6 filter accordions must use DisclosureSection');

    // Descriptive aria-label on active filter chips
    assert.match(source, /aria-label=\{`Quitar filtro de categoría:/);
    assert.match(source, /aria-label=\{`Quitar filtro de temporada:/);
    assert.match(source, /aria-label=\{`Quitar filtro de aroma:/);
    assert.match(source, /aria-label=\{`Quitar filtro de material:/);
    assert.match(source, /aria-label=\{`Quitar filtro de precio:/);
    assert.match(source, /aria-label=\{`Quitar filtro de búsqueda:/);

    // Debounced 300ms polite live region for result count
    assert.match(source, /setAnnouncedTotalCount\(displayedTotalCount\)[\s\S]*300/);
    assert.match(source, /<LiveRegion politeness="polite" role="status"/);
  });

  it('app/productos/[slug]/ProductDetailShell.tsx uses StarRatingGroup, FormField, autoComplete="name", and LiveRegion feedback', () => {
    const source = readSource('app/productos/[slug]/ProductDetailShell.tsx');

    assert.match(source, /import FormField from '@\/components\/ui\/FormField'/);
    assert.match(source, /import LiveRegion from '@\/components\/ui\/LiveRegion'/);
    assert.match(source, /import StarRatingGroup from '@\/components\/ui\/StarRatingGroup'/);
    assert.doesNotMatch(source, /function StarRatingInput\b/);

    assert.match(source, /<form onSubmit=\{handleSubmitReview\} noValidate/);
    assert.match(source, /id="review-autor"/);
    assert.match(source, /autoComplete="name"/);
    assert.match(source, /<StarRatingGroup[\s\S]*legend="Calificación"/);
    assert.match(source, /id="review-comentario"/);
    assert.match(source, /<LiveRegion role="alert" politeness="assertive">/);
    assert.match(source, /<LiveRegion role="status" politeness="polite">/);
  });
});
