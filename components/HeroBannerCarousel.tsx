'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { trackCtaIntent } from '@/lib/analytics';
import { useAutoplayRotation } from '@/hooks/useAutoplayRotation';

export interface BannerSlide {
  id: string;
  slug: string;
  titulo: string;
  subtitulo: string;
  ctaText: string;
  enlace: string;
  desktopSrc: string;
  alt: string;
}

export const BANNERS_DATA: BannerSlide[] = [
  {
    id: 'todos-los-prods',
    slug: 'banner-todos-los-prods',
    titulo: 'Velas de cera de soya hechas a mano',
    subtitulo:
      '28 aromas con envío gratis en Bogotá y Sabana. Entrega en 4 a 6 días hábiles entre elaboración y envío, variable según temporada.',
    ctaText: 'Explorar catálogo',
    enlace: '/catalogo',
    desktopSrc:
      'https://imdyyahjqntkcjdliywt.supabase.co/storage/v1/object/public/productos/banners/banner-todos-los-prods.webp',
    alt: 'Colección de velas artesanales de cera de soya y flores artesanales de Sandra Gil en Bogotá',
  },
  {
    id: 'velas-envase',
    slug: 'banner-velas-envase',
    titulo: 'Velas en envase reutilizable',
    subtitulo: 'Aromas envolventes con combustión limpia para cada espacio de tu hogar.',
    ctaText: 'Ver velas en envase',
    enlace: '/catalogo/velas-en-envase',
    desktopSrc:
      'https://imdyyahjqntkcjdliywt.supabase.co/storage/v1/object/public/productos/banners/banner-velas-envase.webp',
    alt: 'Velas aromáticas en envase artesanal de cera de soya',
  },
  {
    id: 'velas-esculpidas',
    slug: 'banner-velas-esculpidas',
    titulo: 'Velas esculpidas decorativas',
    subtitulo: 'Piezas moldeadas a mano con flores artesanales para regalar o decorar.',
    ctaText: 'Ver velas esculpidas',
    enlace: '/catalogo/velas-esculpidas',
    desktopSrc:
      'https://imdyyahjqntkcjdliywt.supabase.co/storage/v1/object/public/productos/banners/banner-velas-esculpidas.webp',
    alt: 'Velas artesanales esculpidas de cera de soya en Bogotá',
  },
  {
    id: 'jabones-artesanales',
    slug: 'banner-jabones-artesanales',
    titulo: 'Jabones artesanales de glicerina',
    subtitulo: 'Cuidado suave para tu piel con esencias botánicas y acabado hecho a mano.',
    ctaText: 'Ver jabones',
    enlace: '/catalogo/jabones-artesanales',
    desktopSrc:
      'https://imdyyahjqntkcjdliywt.supabase.co/storage/v1/object/public/productos/banners/banner-jabones-artesanales.webp',
    alt: 'Jabones artesanales de glicerina vegetal Sandra Gil Bogotá',
  },
  {
    id: 'velas-bajo-pedido',
    slug: 'banner-velas-bajo-pedido',
    titulo: 'Recordatorios para eventos y marcas',
    subtitulo: 'Personaliza color, aroma y etiqueta sobre nuestros diseños base.',
    ctaText: 'Ver personalizadas',
    enlace: '/personalizadas',
    desktopSrc:
      'https://imdyyahjqntkcjdliywt.supabase.co/storage/v1/object/public/productos/banners/banner-velas-bajo-pedido.webp',
    alt: 'Velas personalizadas bajo pedido para bodas, bautizos y eventos en Bogotá',
  },
];

const AUTOPLAY_DURATION = 9000;
const INITIAL_AUTOPLAY_DELAY = 25000;

export function ResponsiveBannerImage({
  slide,
  isFirst = false,
}: {
  slide: BannerSlide;
  isFirst?: boolean;
}) {
  return (
    <div className="relative w-full aspect-[4/3] sm:aspect-auto sm:h-[380px] lg:h-[460px] overflow-hidden bg-[#EFECE6]">
      <Image
        src={slide.desktopSrc}
        alt={slide.alt}
        fill
        unoptimized
        priority={isFirst}
        fetchPriority={isFirst ? 'high' : undefined}
        loading={isFirst ? 'eager' : 'lazy'}
        sizes="100vw"
        className="object-cover object-right sm:object-center transition-transform duration-700 ease-out group-hover/slide:scale-[1.015]"
      />
    </div>
  );
}

export default function HeroBannerCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loadedSlides, setLoadedSlides] = useState<number[]>([0]);
  const [autoplayReady, setAutoplayReady] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const totalSlides = BANNERS_DATA.length;

  const markSlideLoaded = useCallback(
    (index: number) => {
      const normalized = (index + totalSlides) % totalSlides;
      const next = (normalized + 1) % totalSlides;
      setLoadedSlides((prev) => {
        if (prev.includes(normalized) && prev.includes(next)) return prev;
        return Array.from(new Set([...prev, normalized, next]));
      });
    },
    [totalSlides]
  );

  const goToSlide = useCallback(
    (index: number, announceManual = false) => {
      const target = (index + totalSlides) % totalSlides;
      markSlideLoaded(target);
      setAutoplayReady(true);
      setCurrentIndex(target);
      if (announceManual) {
        setStatusMessage(
          `Diapositiva ${target + 1} de ${totalSlides}: ${BANNERS_DATA[target].titulo}`
        );
      }
    },
    [totalSlides, markSlideLoaded]
  );

  const advanceSlide = useCallback(() => goToSlide(currentIndex + 1, false), [currentIndex, goToSlide]);
  const nextSlide = useCallback(() => goToSlide(currentIndex + 1, true), [currentIndex, goToSlide]);
  const prevSlide = useCallback(() => goToSlide(currentIndex - 1, true), [currentIndex, goToSlide]);

  const {
    isPaused,
    isManuallyPaused,
    prefersReducedMotion,
    togglePause,
    startTouchPause,
    endTouchPause,
    containerProps,
  } = useAutoplayRotation({
    intervalMs: AUTOPLAY_DURATION,
    onAdvance: advanceSlide,
    enabled: autoplayReady,
    resetKey: currentIndex,
  });

  useEffect(() => {
    if (autoplayReady || prefersReducedMotion) return;
    const delayTimer = setTimeout(() => {
      markSlideLoaded(1);
      setAutoplayReady(true);
    }, INITIAL_AUTOPLAY_DELAY);
    return () => clearTimeout(delayTimer);
  }, [autoplayReady, prefersReducedMotion, markSlideLoaded]);

  const handleTogglePause = () => {
    const nextPaused = togglePause();
    if (!nextPaused) {
      markSlideLoaded(currentIndex + 1);
      setAutoplayReady(true);
    }
    setStatusMessage(nextPaused ? 'Presentación pausada' : 'Presentación reanudada');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevSlide();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextSlide();
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = null;
    startTouchPause();
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    endTouchPause();
    if (touchStartX.current === null || touchEndX.current === null) return;
    const diffX = touchStartX.current - touchEndX.current;
    if (diffX > 50) nextSlide();
    else if (diffX < -50) prevSlide();
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const slidesToRender = BANNERS_DATA;
  const isMultiSlide = true;
  const showProgress = autoplayReady && !isPaused && !prefersReducedMotion;

  const renderSlide = (slide: BannerSlide, index: number) => {
    const isActive = index === currentIndex;
    const isFirst = index === 0;
    const HeadingTag = isFirst ? 'h1' : 'h2';

    return (
      <div
        key={slide.id}
        role="group"
        aria-roledescription="slide"
        aria-label={`Slide ${index + 1} de ${totalSlides}: ${slide.titulo}`}
        aria-hidden={!isActive}
        className="relative w-full group/slide bg-[#FAF8F5] shrink-0"
      >
        <Link
          href={slide.enlace}
          prefetch={false}
          tabIndex={isActive ? 0 : -1}
          className="block relative w-full cursor-pointer overflow-hidden focus:outline-none"
        >
          {isFirst || loadedSlides.includes(index) ? (
            <ResponsiveBannerImage slide={slide} isFirst={isFirst} />
          ) : (
            <div
              className="w-full aspect-[4/3] sm:aspect-auto sm:h-[380px] lg:h-[460px] bg-[#EFECE6]"
              aria-hidden="true"
            />
          )}
          {/* Subtle editorial scrim on desktop left side only (mobile image stays completely clear) */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-[#FAF8F5]/95 via-[#FAF8F5]/75 to-transparent pointer-events-none"
          />
        </Link>

        {/* Copy stacked below un-scrimmed photo on mobile; overlaid on desktop with safe clearance from left arrow */}
        <div className="relative sm:absolute sm:inset-0 z-20 sm:pointer-events-none flex flex-col justify-center px-5 pt-5 pb-3 sm:py-10 sm:px-16 md:px-20 lg:pl-20 lg:pr-16 bg-[#FAF8F5] sm:bg-transparent">
          <div className="max-w-lg space-y-2.5 sm:space-y-4">
            <HeadingTag
              className={`font-serif text-[1.65rem] leading-[1.14] sm:text-4xl lg:text-[2.85rem] text-[#2C2A29] tracking-tight ${
                isActive ? 'banner-title-in' : 'max-sm:opacity-100'
              }`}
            >
              {slide.titulo}
            </HeadingTag>
            <p className="text-sm sm:text-base text-[#4E463F] font-normal leading-relaxed max-w-md">
              {slide.subtitulo}
            </p>
            <div className="pt-1 sm:pt-2 pointer-events-auto">
              <Link
                href={slide.enlace}
                prefetch={false}
                tabIndex={isActive ? 0 : -1}
                onClick={() =>
                  trackCtaIntent(
                    isFirst ? 'hero_primary_catalog' : `hero_slide_${slide.id}`,
                    slide.enlace
                  )
                }
                className="inline-flex items-center gap-2 rounded-full px-6 py-3 min-h-[46px] text-sm font-semibold btn-cta-purchase shadow-sm"
              >
                <span>{slide.ctaText}</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label="Colecciones destacadas de Sandra Gil Velas Artesanales"
      className="group relative w-full bg-[#FAF8F5] border-b border-stone-200/70 outline-none"
      onKeyDown={handleKeyDown}
      {...containerProps}
    >
      <div
        className="relative w-full overflow-hidden bg-[#FAF8F5]"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {isMultiSlide ? (
          <div
            className="hero-carousel-track flex w-full transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] motion-reduce:transition-none"
            style={
              currentIndex === 0
                ? undefined
                : { transform: `translateX(-${currentIndex * 100}%)` }
            }
          >
            {slidesToRender.map((slide, index) => renderSlide(slide, index))}
          </div>
        ) : (
          <div className="w-full">{renderSlide(slidesToRender[0], 0)}</div>
        )}

        {/* Arrows hidden on mobile (swipe only) */}
        <button
          type="button"
          onClick={prevSlide}
          aria-label="Ver banner anterior"
          className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#2C2A29] shadow-sm border border-stone-200 items-center justify-center transition-all cursor-pointer opacity-80 group-hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E4A3B]"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={nextSlide}
          aria-label="Ver siguiente banner"
          className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#2C2A29] shadow-sm border border-stone-200 items-center justify-center transition-all cursor-pointer opacity-80 group-hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E4A3B]"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Bottom-centered controls on mobile (below slide, zero collision) / bottom-right pill on desktop */}
        <div className="flex items-center justify-center gap-2 py-2.5 bg-[#FAF8F5] sm:bg-white/90 sm:backdrop-blur-xs sm:py-1.5 sm:px-3 sm:rounded-full sm:border sm:border-stone-200/80 sm:shadow-sm sm:absolute sm:bottom-5 sm:right-6 sm:z-30">
          <button
            type="button"
            onClick={handleTogglePause}
            aria-label={isManuallyPaused ? 'Reanudar presentación' : 'Pausar presentación'}
            aria-pressed={isManuallyPaused}
            className="w-7 h-7 flex items-center justify-center rounded-full text-[#2C2A29] hover:bg-[#EFECE6] transition-colors cursor-pointer"
          >
            {isManuallyPaused ? (
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            ) : (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>

          <div role="group" aria-label="Seleccionar diapositiva" className="flex items-center gap-1.5">
            {BANNERS_DATA.map((slide, idx) => {
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-current={isCurrent ? 'true' : undefined}
                  aria-label={`Ir al slide ${idx + 1}: ${slide.titulo}`}
                  onClick={() => goToSlide(idx, true)}
                  className="p-1 flex items-center justify-center cursor-pointer"
                >
                  <span
                    className={`transition-all duration-300 rounded-full block ${
                      isCurrent
                        ? 'w-6 h-1.5 bg-[#2E4A3B]'
                        : 'w-1.5 h-1.5 bg-stone-400 hover:bg-stone-600'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {showProgress && (
          <div
            key={currentIndex}
            aria-hidden="true"
            className="hero-banner-progress absolute bottom-0 left-0 w-full origin-left h-[2px] bg-[#2E4A3B] z-30"
            style={{ animation: `bannerProgress ${AUTOPLAY_DURATION}ms linear` }}
          />
        )}
      </div>

      <span role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {statusMessage}
      </span>
    </section>
  );
}
