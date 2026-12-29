'use client';

import React, { useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';

export interface AccordionItemProps {
  id?: string;
  title: React.ReactNode;
  eyebrow?: React.ReactNode;
  icon?: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  headingLevel?: 'h2' | 'h3' | 'h4';
  animationDelay?: number;
  children?: React.ReactNode;
}

export default function AccordionItem({
  id,
  title,
  eyebrow,
  icon,
  isOpen,
  onToggle,
  headingLevel = 'h3',
  animationDelay = 0,
  children,
}: AccordionItemProps) {
  const generatedId = useId();
  const baseId = id ?? generatedId;
  const buttonId = `accordion-trigger-${baseId}`;
  const panelId = `accordion-panel-${baseId}`;
  const HeadingTag = headingLevel;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: animationDelay }}
      className={`rounded-2xl border transition-all duration-200 bg-white overflow-hidden ${
        isOpen
          ? 'border-brand-gold/40 shadow-sm ring-1 ring-brand-gold/15'
          : 'border-stone-200/80 hover:border-brand-gold/30 shadow-xs'
      }`}
    >
      <HeadingTag className="m-0">
        <button
          id={buttonId}
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-controls={panelId}
          className="w-full text-left p-3.5 sm:p-4.5 flex items-start justify-between gap-3 cursor-pointer select-none group"
        >
          <span className="flex items-start gap-2.5 sm:gap-3">
            {icon && (
              <span
                aria-hidden="true"
                className={`mt-0.5 w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center shrink-0 transition-colors duration-200 ${
                  isOpen
                    ? 'bg-brand-gold text-white shadow-xs'
                    : 'bg-stone-100 text-stone-400 group-hover:bg-brand-gold/15 group-hover:text-brand-gold'
                }`}
              >
                {icon}
              </span>
            )}
            <span className="block">
              {eyebrow && (
                <span className="block text-[10px] uppercase tracking-wider font-semibold text-brand-gold mb-0.5 font-sans">
                  {eyebrow}
                </span>
              )}
              <span
                className={`block font-serif text-sm sm:text-base leading-snug transition-colors duration-200 ${
                  isOpen
                    ? 'text-brand-brown font-medium'
                    : 'text-stone-800 group-hover:text-brand-brown font-normal'
                }`}
              >
                {title}
              </span>
            </span>
          </span>

          <span
            aria-hidden="true"
            className={`p-1 sm:p-1.5 rounded-full transition-transform duration-300 shrink-0 mt-0.5 ${
              isOpen
                ? 'rotate-180 bg-brand-gold/10 text-brand-gold'
                : 'text-stone-400 group-hover:text-stone-600 group-hover:bg-stone-100'
            }`}
          >
            <ChevronDown className="w-4 h-4" />
          </span>
        </button>
      </HeadingTag>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.04, 0.62, 0.23, 0.98] }}
            className="overflow-hidden"
          >
            <div className="px-3.5 pb-4 sm:px-4.5 sm:pb-5 pt-1 sm:pl-11 border-t border-stone-100">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
