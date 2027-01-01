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
    subtitulo: '28 aromas botánicos hechos a mano en Bogotá.',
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
  {
    id: 'regalos-corporativos',
    slug: 'banner-regalos-corporativos',
    titulo: 'Regalos a domicilio y corporativos',
    subtitulo: 'Detalles artesanales listos para regalar con envío gratis en Bogotá y Sabana.',
    ctaText: 'Ver regalos corporativos',
    enlace: '/regalos-corporativos',
    desktopSrc:
      'https://imdyyahjqntkcjdliywt.supabase.co/storage/v1/object/public/productos/banners/banner-todos-los-prods.webp',
    alt: 'Regalos corporativos y detalles a domicilio en Bogotá de Sandra Gil Velas',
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
    <div className="relative w-full h-[255px] sm:h-[320px] lg:h-[340px] overflow-hidden bg-[#EFECE6]">
      <Image
        src={slide.desktopSrc}
        alt={slide.alt}
        fill
        unoptimized
        priority={isFirst}
        fetchPriority={isFirst ? 'high' : undefined}
        loading={isFirst ? 'eager' : 'lazy'}
        sizes="100vw"
        className="object-cover object-center transition-transform duration-700 ease-out group-hover/slide:scale-[1.015]"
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
              className="w-full h-[255px] sm:h-[320px] lg:h-[340px] bg-[#EFECE6]"
              aria-hidden="true"
            />
          )}
          {/* Refined dark-warm bottom scrim on mobile for crisp white text contrast */}
          <div
            aria-hidden="true"
            className="sm:hidden absolute inset-0 bg-gradient-to-t from-[#1A1613]/92 via-[#1A1613]/58 to-[#1A1613]/15 pointer-events-none"
          />
          {/* Subtle editorial ivory scrim on desktop left side */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-[#FAF8F5]/96 via-[#FAF8F5]/82 to-transparent pointer-events-none"
          />
        </Link>

        {/* Compact overlaid copy on both mobile (bottom-aligned) and desktop (left-aligned with arrow clearance) */}
        <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-end sm:justify-center px-4 pb-11 pt-3 sm:py-6 sm:px-16 md:px-20 lg:pl-20 lg:pr-16">
          <div className="max-w-[300px] sm:max-w-lg space-y-1.5 sm:space-y-3">
            <HeadingTag
              className={`font-serif text-[1.4rem] leading-[1.12] sm:text-3xl lg:text-[2.45rem] text-white sm:text-[#2C2A29] tracking-tight drop-shadow-xs sm:drop-shadow-none text-balance ${
                isActive ? 'banner-title-in' : 'max-sm:opacity-100'
              }`}
            >
              {slide.titulo}
            </HeadingTag>
            <p className="text-[12.5px] sm:text-base text-stone-100/95 sm:text-[#4E463F] font-normal leading-snug max-w-md line-clamp-1 sm:line-clamp-2">
              {slide.subtitulo}
            </p>
            <div className="pt-1 sm:pt-1.5 pointer-events-auto">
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
                className="inline-flex items-center gap-2 rounded-full px-5 py-2 min-h-[40px] sm:min-h-[44px] text-xs sm:text-sm font-semibold btn-cta-purchase shadow-sm"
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

        {/* Compact bottom-right pill on both mobile and desktop (zero collision with left-aligned CTA above) */}
        <div className="absolute bottom-2.5 right-3 sm:bottom-4 sm:right-6 z-30 flex items-center gap-1.5 bg-white/90 backdrop-blur-xs py-1 px-2.5 rounded-full border border-stone-200/80 shadow-sm">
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
