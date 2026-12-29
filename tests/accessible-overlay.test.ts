import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function readFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('AccessibleOverlay wraps Radix UI Dialog primitives with required title and three variants', () => {
  const source = readFile('components/AccessibleOverlay.tsx');

  assert.match(source, /from '@radix-ui\/react-dialog'/);
  assert.match(source, /Dialog\.Root/);
  assert.match(source, /Dialog\.Portal/);
  assert.match(source, /Dialog\.Overlay/);
  assert.match(source, /Dialog\.Content/);
  assert.match(source, /Dialog\.Title/);
  assert.match(source, /Dialog\.Close/);

  assert.match(source, /'drawer-right'/);
  assert.match(source, /'drawer-left'/);
  assert.match(source, /'fullscreen'/);

  // Required accessible title prop (not optional title?: string)
  assert.match(source, /\btitle:\s*string;/);
  assert.doesNotMatch(source, /\btitle\?:\s*string/);
});

test('Header mobile drawer uses AccessibleOverlay without manual body overflow lock', () => {
  const source = readFile('components/Header.tsx');

  assert.match(source, /import AccessibleOverlay,\s*\{\s*AccessibleOverlayClose\s*\}\s*from '\.\/AccessibleOverlay'/);
  assert.match(source, /<AccessibleOverlay[\s\S]*variant="drawer-right"[\s\S]*title="Menú de navegación"[\s\S]*responsiveClassName="lg:hidden"/);
  assert.match(source, /<AccessibleOverlayClose asChild>/);

  // No manual body scroll lock
  assert.doesNotMatch(source, /document\.body\.style\.overflow/);

  // Desktop non-modal dropdown Escape handler remains intact
  assert.match(source, /setCatalogDropdownOpen\(false\)/);
  assert.match(source, /setVelasFlyoutOpen\(false\)/);
});

test('CartDrawer uses AccessibleOverlay without manual overflow lock or Escape listener', () => {
  const source = readFile('components/CartDrawer.tsx');

  assert.match(source, /import AccessibleOverlay,\s*\{\s*AccessibleOverlayClose\s*\}\s*from '\.\/AccessibleOverlay'/);
  assert.match(source, /<AccessibleOverlay[\s\S]*variant="drawer-right"[\s\S]*title="Carrito de compras"/);
  assert.match(source, /<AccessibleOverlayClose asChild>/);

  assert.doesNotMatch(source, /document\.body\.style\.overflow/);
  assert.doesNotMatch(source, /window\.addEventListener\('keydown'/);
});

test('CatalogShell mobile filter drawer uses AccessibleOverlay with Filtros title and no manual listeners', () => {
  const source = readFile('app/catalogo/CatalogShell.tsx');

  assert.match(source, /import AccessibleOverlay,\s*\{\s*AccessibleOverlayClose\s*\}\s*from '@\/components\/AccessibleOverlay'/);
  assert.match(source, /<AccessibleOverlay[\s\S]*variant="drawer-left"[\s\S]*title="Filtros"[\s\S]*responsiveClassName="lg:hidden"/);
  assert.match(source, /<AccessibleOverlayClose asChild>/);

  assert.doesNotMatch(source, /document\.body\.style\.overflow/);
  assert.doesNotMatch(source, /window\.addEventListener\('keydown'/);
});

test('RecordatoriosFullscreen coordinates AccessibleOverlay with AnimatePresence, forceMount, asChild, and theme variables', () => {
  const source = readFile('components/recordatorios/RecordatoriosFullscreen.tsx');

  assert.match(source, /import AccessibleOverlay,\s*\{[\s\S]*AccessibleOverlayClose[\s\S]*AccessibleOverlayTitle[\s\S]*\}\s*from '@\/components\/AccessibleOverlay'/);
  assert.match(source, /PresenceWrapper=\{AnimatePresence\}/);
  assert.match(source, /forceMount/);
  assert.match(source, /contentAsChild/);
  assert.match(source, /useReducedMotion/);
  assert.match(source, /<AccessibleOverlayTitle asChild>/);
  assert.match(source, /'--evt-bg':\s*evento\.theme\.bg/);
  assert.match(source, /onOpenAutoFocus/);

  assert.doesNotMatch(source, /document\.body\.style\.overflow/);
  assert.doesNotMatch(source, /window\.addEventListener\('keydown'/);
});
