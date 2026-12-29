'use client';

import React from 'react';
import Image, { ImageProps } from 'next/image';
import { DEFAULT_FALLBACK_IMAGE, formatSupabaseUrl } from '@/lib/image-url';

export { DEFAULT_FALLBACK_IMAGE, formatSupabaseUrl } from '@/lib/image-url';

export interface SkeletonImageProps extends Partial<Omit<ImageProps, 'src' | 'alt'>> {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fill?: boolean;
  sizes?: string;
  priority?: boolean;
  fallbackSrc?: string;
}

/**
 * Image component with built-in skeleton pulse loader, Next.js Image optimization,
 * responsive sizes prop, Supabase URL formatting, and graceful SVG fallback handling.
 */
export default function SkeletonImage({
  src,
  alt,
  className = '',
  fill = true,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  priority = false,
  fallbackSrc = DEFAULT_FALLBACK_IMAGE,
  onError: _onError,
  ...props
}: SkeletonImageProps) {
  const formatted = formatSupabaseUrl(src);
  const imgSrc = formatted === DEFAULT_FALLBACK_IMAGE ? fallbackSrc : formatted;

  return (
    <Image
      src={imgSrc}
      alt={alt}
      fill={fill}
      sizes={fill ? sizes : undefined}
      priority={priority && !imgSrc.startsWith('data:')}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      unoptimized={imgSrc.startsWith('data:')}
      className={className}
      {...props}
    />
  );
}


