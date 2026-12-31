'use client';

import React, { useCallback, useState } from 'react';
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
 * Image component with real shimmer skeleton loader (unmounted immediately for cached images
 * via ref callback), direct WebP serving (zero Vercel Image Transformations), and fallback handling.
 */
export default function SkeletonImage({
  src,
  alt,
  className = '',
  fill = true,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  priority = false,
  fallbackSrc = DEFAULT_FALLBACK_IMAGE,
  onError,
  onLoad,
  ...props
}: SkeletonImageProps) {
  const formatted = formatSupabaseUrl(src);
  const initialSrc = formatted === DEFAULT_FALLBACK_IMAGE ? fallbackSrc : formatted;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const imgSrc = failedSrc === initialSrc ? fallbackSrc : initialSrc;
  const isLoaded = priority || loadedSrc === imgSrc;

  const imgRef = useCallback(
    (node: HTMLImageElement | null) => {
      if (node && node.complete && node.naturalWidth > 0) {
        setLoadedSrc(imgSrc);
      }
    },
    [imgSrc]
  );

  return (
    <>
      {!isLoaded && (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[#EFECE6] animate-pulse pointer-events-none"
        />
      )}
      <Image
        ref={imgRef}
        src={imgSrc}
        alt={alt}
        fill={fill}
        sizes={fill ? sizes : undefined}
        priority={priority && !imgSrc.startsWith('data:')}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        unoptimized
        onLoad={(e) => {
          setLoadedSrc(imgSrc);
          onLoad?.(e);
        }}
        onError={(e) => {
          if (imgSrc !== fallbackSrc) {
            setFailedSrc(initialSrc);
          } else {
            setLoadedSrc(imgSrc);
          }
          onError?.(e);
        }}
        className={className}
        {...props}
      />
    </>
  );
}
