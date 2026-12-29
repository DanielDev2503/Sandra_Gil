'use client';

import React from 'react';
import Link from 'next/link';

export interface ProductCardMediaProps {
  href: string;
  ariaLabel: string;
  prefetch?: boolean;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  className?: string;
  linkClassName?: string;
  badge?: React.ReactNode;
  overlay?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Shared product card media wrapper that keeps the interactive <Link>
 * scoped strictly to the image while rendering status badges and hover
 * overlays as pointer-events-none siblings outside the link.
 *
 * This prevents visible badge/overlay copy from conflicting with the
 * link's accessible name (WCAG 2.2 SC 2.5.3 / Technique G211).
 */
export default function ProductCardMedia({
  href,
  ariaLabel,
  prefetch,
  onClick,
  className = '',
  linkClassName = 'block w-full h-full relative',
  badge,
  overlay,
  children,
}: ProductCardMediaProps) {
  return (
    <div className={`relative ${className}`.trim()}>
      <Link
        href={href}
        prefetch={prefetch}
        onClick={onClick}
        aria-label={ariaLabel}
        className={linkClassName}
      >
        {children}
      </Link>
      {badge && <div className="pointer-events-none">{badge}</div>}
      {overlay && <div className="pointer-events-none">{overlay}</div>}
    </div>
  );
}
