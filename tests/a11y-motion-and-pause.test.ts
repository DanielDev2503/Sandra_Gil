import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { computeAutoplayPausedState } from '../hooks/useAutoplayRotation';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import MotionProvider from '../components/MotionProvider';

const root = path.resolve(process.cwd());

describe('usePrefersReducedMotion SSR safety (WCAG 2.2 SC 2.3.3 Technique SCR40)', () => {
  it('returns false during server-side rendering without throwing or hydration mismatch', () => {
    function Probe() {
      const reduced = usePrefersReducedMotion();
      return React.createElement('span', { 'data-reduced': String(reduced) }, reduced ? 'yes' : 'no');
    }

    const html = renderToStaticMarkup(React.createElement(Probe));
    assert.equal(html, '<span data-reduced="false">no</span>');
  });
});

describe('useAutoplayRotation pause state precedence (WCAG 2.2 SC 2.2.2 & 2.3.3)', () => {
  it('defaults to active when reduced motion is false and user has not paused', () => {
    const state = computeAutoplayPausedState({
      userPauseOverride: null,
      prefersReducedMotion: false,
      isHovered: false,
      isFocused: false,
      isTouchActive: false,
      isDocumentHidden: false,
    });

    assert.equal(state.isManuallyPaused, false);
    assert.equal(state.isTransientlyPaused, false);
    assert.equal(state.isPaused, false);
  });

  it('defaults to paused when prefers-reduced-motion is enabled', () => {
    const state = computeAutoplayPausedState({
      userPauseOverride: null,
      prefersReducedMotion: true,
      isHovered: false,
      isFocused: false,
      isTouchActive: false,
      isDocumentHidden: false,
    });

    assert.equal(state.isManuallyPaused, true);
    assert.equal(state.isTransientlyPaused, false);
    assert.equal(state.isPaused, true);
  });

  it('keeps explicit user pause active after hover, focus, touch, and tab visibility clear', () => {
    const duringTransient = computeAutoplayPausedState({
      userPauseOverride: true,
      prefersReducedMotion: false,
      isHovered: true,
      isFocused: true,
      isTouchActive: true,
      isDocumentHidden: true,
    });
    assert.equal(duringTransient.isManuallyPaused, true);
    assert.equal(duringTransient.isPaused, true);

    const afterTransientClears = computeAutoplayPausedState({
      userPauseOverride: true,
      prefersReducedMotion: false,
      isHovered: false,
      isFocused: false,
      isTouchActive: false,
      isDocumentHidden: false,
    });
    assert.equal(afterTransientClears.isManuallyPaused, true);
    assert.equal(afterTransientClears.isTransientlyPaused, false);
    assert.equal(afterTransientClears.isPaused, true);
  });

  it('pauses transiently on hover/focus/touch/hidden without marking manual pause', () => {
    for (const key of ['isHovered', 'isFocused', 'isTouchActive', 'isDocumentHidden'] as const) {
      const state = computeAutoplayPausedState({
        userPauseOverride: null,
        prefersReducedMotion: false,
        isHovered: key === 'isHovered',
        isFocused: key === 'isFocused',
        isTouchActive: key === 'isTouchActive',
        isDocumentHidden: key === 'isDocumentHidden',
      });
      assert.equal(state.isManuallyPaused, false, `${key} must not flip isManuallyPaused`);
      assert.equal(state.isTransientlyPaused, true, `${key} must set isTransientlyPaused`);
      assert.equal(state.isPaused, true, `${key} must pause timer`);
    }
  });
});

describe('AnnouncementBar accessible rotation and pause control (WCAG 2.2 SC 2.2.2, 4.1.2, 4.1.3)', () => {
  const source = fs.readFileSync(path.join(root, 'components/AnnouncementBar.tsx'), 'utf8');

  it('uses useAutoplayRotation and omits aria-live="polite" from the rotating region', () => {
    assert.equal(source.includes('useAutoplayRotation'), true);
    const regionMatch = source.match(/<div\s+role="region"[\s\S]*?>/);
    assert.ok(regionMatch, 'AnnouncementBar must render role="region" container');
    assert.equal(
      regionMatch[0].includes('aria-live='),
      false,
      'rotating region must not set aria-live="polite"'
    );
  });

  it('renders a visible keyboard-focusable Pause/Play button with Spanish labels and aria-pressed', () => {
    assert.equal(source.includes('Pausar avisos'), true);
    assert.equal(source.includes('Reanudar avisos'), true);
    assert.equal(source.includes('aria-pressed={isManuallyPaused}'), true);
    assert.equal(source.includes('min-w-[28px] min-h-[28px]'), true);
  });
});

describe('HeroBannerCarousel accessible controls and valid ARIA roles (WCAG 2.2 SC 2.2.2 & 4.1.2)', () => {
  const source = fs.readFileSync(path.join(root, 'components/HeroBannerCarousel.tsx'), 'utf8');

  it('replaces invalid tablist/tab roles with native button group and aria-current', () => {
    assert.equal(source.includes('role="tablist"'), false, 'must not render role="tablist"');
    assert.equal(source.includes('role="tab"'), false, 'must not render role="tab"');
    assert.equal(source.includes('aria-selected='), false, 'must not render aria-selected');

    assert.match(source, /role="group"\s+aria-label="Seleccionar diapositiva"/);
    assert.equal(source.includes("aria-current={isCurrent ? 'true' : undefined}"), true);
  });

  it('uses useAutoplayRotation, renders Pause/Play button with Spanish labels, and guards bannerProgress', () => {
    assert.equal(source.includes('useAutoplayRotation'), true);
    assert.equal(source.includes('Pausar presentación'), true);
    assert.equal(source.includes('Reanudar presentación'), true);
    assert.equal(source.includes('aria-pressed={isManuallyPaused}'), true);
    assert.equal(source.includes('autoplayReady && !isPaused && !prefersReducedMotion'), true);
  });

  it('preserves slide group semantics, non-focusable inactive slide links, and LCP delay', () => {
    assert.equal(source.includes("role: 'group'"), true);
    assert.equal(source.includes("'aria-roledescription': 'slide'"), true);
    assert.equal(source.includes("'aria-hidden': !isActive"), true);
    assert.equal(source.includes('tabIndex={isActive ? 0 : -1}'), true);
    assert.equal(source.includes('INITIAL_AUTOPLAY_DELAY = 25000'), true);
  });
});

describe('MotionProvider, layout wiring, and reduced-motion CSS guards (WCAG 2.2 SC 2.3.3)', () => {
  it('renders children through MotionProvider', () => {
    const html = renderToStaticMarkup(
      React.createElement(MotionProvider, null, React.createElement('div', null, 'Contenido'))
    );
    assert.equal(html, '<div>Contenido</div>');
  });

  it('wraps RootLayout children in MotionProvider with MotionConfig reducedMotion="user"', () => {
    const providerSource = fs.readFileSync(
      path.join(root, 'components/MotionProvider.tsx'),
      'utf8'
    );
    assert.equal(providerSource.includes('reducedMotion="user"'), true);
    assert.equal(providerSource.includes("from 'motion/react'"), true);

    const layoutSource = fs.readFileSync(
      path.join(root, 'app/layout.tsx'),
      'utf8'
    );
    assert.equal(layoutSource.includes('MotionProvider'), true);
    assert.equal(layoutSource.includes('<MotionProvider>'), true);
  });

  it('guards slideIn, bannerProgress, .banner-title-in, and carousel transitions in globals.css', () => {
    const css = fs.readFileSync(path.join(root, 'app/globals.css'), 'utf8');
    const mediaIdx = css.indexOf('@media (prefers-reduced-motion: reduce)');
    assert.ok(mediaIdx > -1, 'globals.css must declare @media (prefers-reduced-motion: reduce)');

    const reducedBlock = css.slice(mediaIdx);
    assert.equal(reducedBlock.includes('.banner-title-in'), true);
    assert.equal(reducedBlock.includes('slideIn'), true);
    assert.equal(reducedBlock.includes('bannerProgress'), true);
    assert.equal(reducedBlock.includes('.hero-carousel-track'), true);
    assert.equal(reducedBlock.includes('animation: none !important'), true);
    assert.equal(reducedBlock.includes('transition: none !important'), true);
  });
});
