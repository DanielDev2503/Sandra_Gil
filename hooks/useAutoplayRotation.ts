'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

export interface AutoplayPauseSignals {
  userPauseOverride: boolean | null;
  prefersReducedMotion: boolean;
  isHovered: boolean;
  isFocused: boolean;
  isTouchActive: boolean;
  isDocumentHidden: boolean;
}

export interface AutoplayPauseState {
  /** Whether autoplay is explicitly paused by the user or default-paused by reduced motion. */
  isManuallyPaused: boolean;
  /** Whether autoplay is temporarily paused by hover, focus, touch, or hidden tab. */
  isTransientlyPaused: boolean;
  /** Whether autoplay timer should currently be stopped for any reason. */
  isPaused: boolean;
}

/**
 * Pure state resolver for autoplay pause precedence.
 * Transient signals (hover, focus, touch, tab visibility) never mutate or override
 * explicit user pause or reduced-motion default pause.
 */
export function computeAutoplayPausedState(
  signals: AutoplayPauseSignals
): AutoplayPauseState {
  const isManuallyPaused = signals.userPauseOverride ?? signals.prefersReducedMotion;
  const isTransientlyPaused =
    signals.isHovered ||
    signals.isFocused ||
    signals.isTouchActive ||
    signals.isDocumentHidden;

  return {
    isManuallyPaused,
    isTransientlyPaused,
    isPaused: isManuallyPaused || isTransientlyPaused,
  };
}

export interface UseAutoplayRotationOptions {
  /** Interval between automatic advances in milliseconds. */
  intervalMs: number;
  /** Callback invoked on each autoplay tick. */
  onAdvance: () => void;
  /** Whether autoplay is eligible to run (e.g. after initial LCP delay). Defaults to true. */
  enabled?: boolean;
  /** Optional key that resets the interval timer when changed (e.g. current slide index). */
  resetKey?: string | number;
}

export interface UseAutoplayRotationResult {
  /** Effective pause state (manual/reduced-motion OR transient hover/focus/touch/hidden). */
  isPaused: boolean;
  /** Explicit user pause state (or reduced-motion default pause) for Pause/Play controls. */
  isManuallyPaused: boolean;
  /** Current prefers-reduced-motion value. */
  prefersReducedMotion: boolean;
  /** Toggle explicit pause state and return the next `isManuallyPaused` value. */
  togglePause: () => boolean;
  /** Explicitly pause rotation. */
  pause: () => void;
  /** Explicitly resume rotation. */
  resume: () => void;
  /** Pause transiently during a touch gesture without affecting explicit pause state. */
  startTouchPause: () => void;
  /** End transient touch pause without affecting explicit pause state. */
  endTouchPause: () => void;
  /** Event handlers to spread onto the rotating region container. */
  containerProps: {
    onMouseEnter: () => void;
    onMouseLeave: () => void;
    onFocus: () => void;
    onBlur: (event: React.FocusEvent<HTMLElement>) => void;
  };
}

/**
 * Shared autoplay rotation hook composing `usePrefersReducedMotion` with:
 * - explicit user pause/resume state
 * - reduced-motion default pause
 * - transient hover, keyboard focus, touch, and document visibility pause
 * (WCAG 2.2 SC 2.2.2 Technique G4)
 */
export function useAutoplayRotation({
  intervalMs,
  onAdvance,
  enabled = true,
  resetKey,
}: UseAutoplayRotationOptions): UseAutoplayRotationResult {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [prevPrefersReducedMotion, setPrevPrefersReducedMotion] =
    useState(prefersReducedMotion);
  const [userPauseOverride, setUserPauseOverride] = useState<boolean | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTouchActive, setIsTouchActive] = useState(false);
  const [isDocumentHidden, setIsDocumentHidden] = useState(false);

  // If the user enables OS/DevTools reduced motion while on the page, return to default-paused.
  if (prevPrefersReducedMotion !== prefersReducedMotion) {
    setPrevPrefersReducedMotion(prefersReducedMotion);
    if (prefersReducedMotion) {
      setUserPauseOverride(null);
    }
  }

  const onAdvanceRef = useRef(onAdvance);
  useEffect(() => {
    onAdvanceRef.current = onAdvance;
  }, [onAdvance]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibilityChange = () => {
      setIsDocumentHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const { isManuallyPaused, isPaused } = computeAutoplayPausedState({
    userPauseOverride,
    prefersReducedMotion,
    isHovered,
    isFocused,
    isTouchActive,
    isDocumentHidden,
  });

  useEffect(() => {
    if (!enabled || isPaused || intervalMs <= 0) return;

    const timer = setInterval(() => {
      onAdvanceRef.current();
    }, intervalMs);

    return () => clearInterval(timer);
  }, [enabled, isPaused, intervalMs, resetKey]);

  const pause = useCallback(() => {
    setUserPauseOverride(true);
  }, []);

  const resume = useCallback(() => {
    setUserPauseOverride(false);
  }, []);

  const togglePause = useCallback(() => {
    const nextPaused = !isManuallyPaused;
    setUserPauseOverride(nextPaused);
    return nextPaused;
  }, [isManuallyPaused]);

  const startTouchPause = useCallback(() => {
    setIsTouchActive(true);
  }, []);

  const endTouchPause = useCallback(() => {
    setIsTouchActive(false);
  }, []);

  const onMouseEnter = useCallback(() => {
    setIsHovered(true);
  }, []);

  const onMouseLeave = useCallback(() => {
    setIsHovered(false);
  }, []);

  const onFocus = useCallback(() => {
    setIsFocused(true);
  }, []);

  const onBlur = useCallback((event: React.FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsFocused(false);
    }
  }, []);

  return {
    isPaused,
    isManuallyPaused,
    prefersReducedMotion,
    togglePause,
    pause,
    resume,
    startTouchPause,
    endTouchPause,
    containerProps: {
      onMouseEnter,
      onMouseLeave,
      onFocus,
      onBlur,
    },
  };
}

export default useAutoplayRotation;
