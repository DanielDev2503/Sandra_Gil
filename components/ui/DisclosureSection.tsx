'use client';

import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export interface DisclosureSectionProps {
  title: string;
  open: boolean;
  onToggle: () => void;
  badge?: React.ReactNode;
  className?: string;
  buttonClassName?: string;
  panelClassName?: string;
  children: React.ReactNode;
}

export default function DisclosureSection({
  title,
  open,
  onToggle,
  badge,
  className = 'border-b border-stone-200/70 pb-4',
  buttonClassName = 'w-full flex items-center justify-between py-1 text-left group cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50',
  panelClassName = 'mt-3 pt-1',
  children,
}: DisclosureSectionProps) {
  const panelId = useId();

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className={buttonClassName}
      >
        <span className="font-serif font-medium text-stone-900 text-sm group-hover:text-brand-brown transition">
          {title}
        </span>
        <div className="flex items-center gap-2">
          {badge}
          <ChevronDown
            aria-hidden="true"
            className={`w-4 h-4 text-stone-400 transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      <div id={panelId} hidden={!open} className={open ? panelClassName : undefined}>
        {open ? children : null}
      </div>
    </div>
  );
}
