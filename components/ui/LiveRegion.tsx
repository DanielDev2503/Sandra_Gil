'use client';

import React from 'react';

export interface LiveRegionProps {
  politeness?: 'polite' | 'assertive';
  role?: 'status' | 'alert';
  atomic?: boolean;
  srOnly?: boolean;
  as?: 'div' | 'span' | 'p';
  className?: string;
  children?: React.ReactNode;
}

export default function LiveRegion({
  politeness,
  role,
  atomic = true,
  srOnly = false,
  as: Component = 'div',
  className,
  children,
}: LiveRegionProps) {
  const resolvedPoliteness = politeness ?? (role === 'alert' ? 'assertive' : 'polite');
  const resolvedRole = role ?? (resolvedPoliteness === 'assertive' ? 'alert' : 'status');
  const combinedClassName = [srOnly ? 'sr-only' : '', className ?? ''].filter(Boolean).join(' ') || undefined;

  return (
    <Component
      role={resolvedRole}
      aria-live={resolvedPoliteness}
      aria-atomic={atomic ? 'true' : 'false'}
      className={combinedClassName}
    >
      {children}
    </Component>
  );
}
