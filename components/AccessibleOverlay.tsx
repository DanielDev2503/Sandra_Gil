'use client';

import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';

export type AccessibleOverlayVariant = 'drawer-right' | 'drawer-left' | 'fullscreen';

export interface AccessibleOverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variant: AccessibleOverlayVariant;
  /** Required accessible name for the dialog (WCAG 2.2 SC 4.1.2). */
  title: string;
  /** Optional accessible description announced by screen readers. */
  description?: string;
  /** Visually hide the default Dialog.Title with sr-only (defaults to true). */
  hideTitle?: boolean;
  titleClassName?: string;
  /** Set true if a custom <AccessibleOverlayTitle> is rendered inside children. */
  customTitle?: boolean;
  /** Responsive visibility class (e.g. "lg:hidden") applied to overlay and content. */
  responsiveClassName?: string;
  /** Stacking context class (defaults to "z-50"). */
  zIndexClassName?: string;
  /** Whether to render the backdrop overlay (defaults to true for drawers, false for fullscreen). */
  showOverlay?: boolean;
  overlayClassName?: string;
  contentClassName?: string;
  contentStyle?: React.CSSProperties;
  contentRef?: React.Ref<HTMLDivElement>;
  /**
   * Forward forceMount to Dialog.Portal and Dialog.Content for coordinating
   * exit animations with libraries like motion/react AnimatePresence.
   */
  forceMount?: boolean;
  /**
   * Render Dialog.Content with asChild so the single child element (e.g. motion.div)
   * receives dialog semantics, refs, and styles directly.
   */
  contentAsChild?: boolean;
  /** Optional presence wrapper (e.g. AnimatePresence) wrapping Dialog.Portal. */
  PresenceWrapper?: React.ComponentType<{ children?: React.ReactNode }>;
  onOpenAutoFocus?: React.ComponentPropsWithoutRef<typeof Dialog.Content>['onOpenAutoFocus'];
  onCloseAutoFocus?: React.ComponentPropsWithoutRef<typeof Dialog.Content>['onCloseAutoFocus'];
  onEscapeKeyDown?: React.ComponentPropsWithoutRef<typeof Dialog.Content>['onEscapeKeyDown'];
  onPointerDownOutside?: React.ComponentPropsWithoutRef<typeof Dialog.Content>['onPointerDownOutside'];
  onInteractOutside?: React.ComponentPropsWithoutRef<typeof Dialog.Content>['onInteractOutside'];
  children: React.ReactNode;
}

const VARIANT_OVERLAY_CLASSES: Record<AccessibleOverlayVariant, string> = {
  'drawer-right': 'fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity duration-300',
  'drawer-left': 'fixed inset-0 bg-stone-950/60 backdrop-blur-xs transition-opacity duration-300',
  fullscreen: 'fixed inset-0 bg-black/40',
};

const VARIANT_CONTENT_CLASSES: Record<AccessibleOverlayVariant, string> = {
  'drawer-right': 'fixed inset-y-0 right-0 h-full focus:outline-none',
  'drawer-left': 'fixed inset-y-0 left-0 h-full focus:outline-none',
  fullscreen: 'fixed inset-0 overflow-y-auto focus:outline-none',
};

function joinClasses(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export const AccessibleOverlayClose = Dialog.Close;
export const AccessibleOverlayTitle = Dialog.Title;
export const AccessibleOverlayDescription = Dialog.Description;

export default function AccessibleOverlay({
  open,
  onOpenChange,
  variant,
  title,
  description,
  hideTitle = true,
  titleClassName,
  customTitle = false,
  responsiveClassName,
  zIndexClassName = 'z-50',
  showOverlay = variant !== 'fullscreen',
  overlayClassName,
  contentClassName,
  contentStyle,
  contentRef,
  forceMount = false,
  contentAsChild = false,
  PresenceWrapper,
  onOpenAutoFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onPointerDownOutside,
  onInteractOutside,
  children,
}: AccessibleOverlayProps) {
  const previouslyFocusedRef = React.useRef<HTMLElement | null>(null);

  const handleOpenAutoFocus: React.ComponentPropsWithoutRef<typeof Dialog.Content>['onOpenAutoFocus'] = (
    event
  ) => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
      previouslyFocusedRef.current = active;
    }
    onOpenAutoFocus?.(event);
  };

  const handleCloseAutoFocus: React.ComponentPropsWithoutRef<typeof Dialog.Content>['onCloseAutoFocus'] = (
    event
  ) => {
    onCloseAutoFocus?.(event);
    if (!event.defaultPrevented && previouslyFocusedRef.current?.isConnected) {
      event.preventDefault();
      previouslyFocusedRef.current.focus();
    }
    previouslyFocusedRef.current = null;
  };

  const mergedOverlayClassName = joinClasses(
    VARIANT_OVERLAY_CLASSES[variant],
    zIndexClassName,
    responsiveClassName,
    overlayClassName
  );

  const mergedContentClassName = joinClasses(
    VARIANT_CONTENT_CLASSES[variant],
    zIndexClassName,
    responsiveClassName,
    contentClassName
  );

  const describedByProp = description ? {} : { 'aria-describedby': undefined };

  const portalContent = (
    <Dialog.Portal key="accessible-overlay-portal" forceMount={forceMount ? true : undefined}>
      {showOverlay && (
        <Dialog.Overlay
          forceMount={forceMount ? true : undefined}
          className={mergedOverlayClassName}
        />
      )}
      <Dialog.Content
        ref={contentRef}
        aria-modal="true"
        forceMount={forceMount ? true : undefined}
        asChild={contentAsChild}
        className={mergedContentClassName}
        style={contentStyle}
        onOpenAutoFocus={handleOpenAutoFocus}
        onCloseAutoFocus={handleCloseAutoFocus}
        onEscapeKeyDown={onEscapeKeyDown}
        onPointerDownOutside={onPointerDownOutside}
        onInteractOutside={onInteractOutside}
        {...describedByProp}
      >
        {contentAsChild ? (
          children
        ) : (
          <>
            {!customTitle && (
              <Dialog.Title className={hideTitle ? 'sr-only' : titleClassName}>
                {title}
              </Dialog.Title>
            )}
            {description && (
              <Dialog.Description className="sr-only">{description}</Dialog.Description>
            )}
            {children}
          </>
        )}
      </Dialog.Content>
    </Dialog.Portal>
  );

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {PresenceWrapper ? (
        <PresenceWrapper>{open ? portalContent : null}</PresenceWrapper>
      ) : (
        portalContent
      )}
    </Dialog.Root>
  );
}
