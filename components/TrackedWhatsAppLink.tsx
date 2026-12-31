'use client';

import React from 'react';
import Link from 'next/link';
import { trackCtaIntent, trackSelectItem, trackWhatsAppClick, type AnalyticsItem } from '@/lib/analytics';

interface TrackedWhatsAppLinkProps {
  href: string;
  context: string;
  productName?: string;
  estimatedValue?: number;
  className?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}

export function TrackedWhatsAppLink({
  href,
  context,
  productName,
  estimatedValue,
  className,
  ariaLabel,
  children,
}: TrackedWhatsAppLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      onClick={() => trackWhatsAppClick(context, productName, estimatedValue)}
      className={className}
    >
      {children}
    </a>
  );
}

interface TrackedCtaLinkProps {
  href: string;
  ctaName: string;
  prefetch?: boolean;
  className?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}

export function TrackedCtaLink({
  href,
  ctaName,
  prefetch = false,
  className,
  ariaLabel,
  children,
}: TrackedCtaLinkProps) {
  return (
    <Link
      href={href}
      prefetch={prefetch}
      aria-label={ariaLabel}
      onClick={() => trackCtaIntent(ctaName, href)}
      className={className}
    >
      {children}
    </Link>
  );
}

interface TrackedProductLinkProps {
  href: string;
  listName: string;
  item: AnalyticsItem;
  prefetch?: boolean;
  className?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}

export function TrackedProductLink({
  href,
  listName,
  item,
  prefetch = false,
  className,
  ariaLabel,
  children,
}: TrackedProductLinkProps) {
  return (
    <Link
      href={href}
      prefetch={prefetch}
      aria-label={ariaLabel}
      onClick={() => trackSelectItem(listName, item)}
      className={className}
    >
      {children}
    </Link>
  );
}
