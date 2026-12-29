'use client';

import React from 'react';
import { MessageCircle } from 'lucide-react';

export interface WhatsAppQuoteLinkProps {
  href: string;
  label: string;
  productName: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  className?: string;
  iconClassName?: string;
  labelClassName?: string;
}

/**
 * Shared WhatsApp quote link that derives its accessible name directly from
 * DOM content: the exact visible label followed by a visually hidden product
 * context suffix (` para {productName}`).
 *
 * Satisfies WCAG 2.2 SC 2.5.3 Label in Name (Technique G208) and SC 2.4.4
 * Link Purpose (In Context) without duplicating copy in aria-label.
 */
export default function WhatsAppQuoteLink({
  href,
  label,
  productName,
  onClick,
  className,
  iconClassName = 'w-3.5 h-3.5 text-amber-800 shrink-0',
  labelClassName = 'truncate',
}: WhatsAppQuoteLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={className}
    >
      <MessageCircle className={iconClassName} aria-hidden="true" />
      <span className={labelClassName || undefined}>{label}</span>
      <span className="sr-only">{` para ${productName}`}</span>
    </a>
  );
}
