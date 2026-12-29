'use client';

import React, { useId, useState } from 'react';
import { Star } from 'lucide-react';

const STAR_LABELS: Record<number, string> = {
  1: 'Mala',
  2: 'Regular',
  3: 'Buena',
  4: 'Muy buena',
  5: 'Excelente',
};

export interface StarRatingGroupProps {
  legend: string;
  value: number;
  onChange: (rating: number) => void;
  required?: boolean;
  error?: string;
  name?: string;
  className?: string;
  legendClassName?: string;
  firstInputRef?: React.Ref<HTMLInputElement>;
}

export default function StarRatingGroup({
  legend,
  value,
  onChange,
  required = false,
  error,
  name,
  className,
  legendClassName = 'block text-xs font-medium text-stone-600 mb-1 font-sans',
  firstInputRef,
}: StarRatingGroupProps) {
  const generatedId = useId();
  const groupName = name ?? `star-rating-${generatedId}`;
  const errorId = `${generatedId}-error`;
  const [hovered, setHovered] = useState(0);

  return (
    <fieldset
      className={className ? `border-0 p-0 m-0 ${className}` : 'border-0 p-0 m-0'}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
    >
      <legend className={legendClassName}>
        {legend}
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-red-600">
            *
          </span>
        )}
      </legend>

      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => {
          const isChecked = value === star;
          const isHighlighted = star <= (hovered || value);

          return (
            <label
              key={star}
              onMouseEnter={() => setHovered(star)}
              onMouseLeave={() => setHovered(0)}
              className="relative inline-flex items-center justify-center p-0.5 rounded-sm transition-transform duration-150 hover:scale-110 cursor-pointer focus-within:ring-2 focus-within:ring-brand-gold focus-within:ring-offset-1"
            >
              <input
                ref={star === 1 ? firstInputRef : undefined}
                type="radio"
                name={groupName}
                value={star}
                checked={isChecked}
                required={required}
                onChange={() => onChange(star)}
                className="sr-only"
              />
              <span className="sr-only">
                {star} {star === 1 ? 'estrella' : 'estrellas'} — {STAR_LABELS[star]}
              </span>
              <Star
                aria-hidden="true"
                className={`w-6 h-6 transition-colors duration-150 ${
                  isHighlighted ? 'text-amber-400 fill-current' : 'text-stone-300'
                }`}
              />
            </label>
          );
        })}

        {value > 0 && STAR_LABELS[value] && (
          <span aria-hidden="true" className="ml-2 text-xs text-stone-500 font-sans">
            {STAR_LABELS[value]}
          </span>
        )}
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-600 mt-1 font-sans">
          {error}
        </p>
      )}
    </fieldset>
  );
}
