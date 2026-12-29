'use client';

import React, { useId } from 'react';

export interface FormFieldControlProps {
  id: string;
  required?: boolean;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
}

export interface FormFieldProps {
  id?: string;
  label: React.ReactNode;
  labelRight?: React.ReactNode;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string;
  className?: string;
  labelClassName?: string;
  hintClassName?: string;
  errorClassName?: string;
  children: (controlProps: FormFieldControlProps) => React.ReactNode;
}

export default function FormField({
  id,
  label,
  labelRight,
  required = false,
  hint,
  error,
  className,
  labelClassName = 'block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5',
  hintClassName = 'text-xs text-stone-500 mt-1',
  errorClassName = 'text-xs text-red-600 mt-1',
  children,
}: FormFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;

  const describedByIds: string[] = [];
  if (hint) describedByIds.push(hintId);
  if (error) describedByIds.push(errorId);

  const controlProps: FormFieldControlProps = {
    id: fieldId,
    ...(required ? { required: true } : {}),
    ...(error ? { 'aria-invalid': true } : {}),
    ...(describedByIds.length > 0 ? { 'aria-describedby': describedByIds.join(' ') } : {}),
  };

  return (
    <div className={className}>
      <label
        htmlFor={fieldId}
        className={labelRight ? `${labelClassName} flex items-center justify-between` : labelClassName}
      >
        <span>
          {label}
          {required && (
            <span aria-hidden="true" className="ml-0.5 text-red-600">
              *
            </span>
          )}
        </span>
        {labelRight}
      </label>

      {children(controlProps)}

      {hint && (
        <p id={hintId} className={hintClassName}>
          {hint}
        </p>
      )}

      {error && (
        <p id={errorId} role="alert" className={errorClassName}>
          {error}
        </p>
      )}
    </div>
  );
}
