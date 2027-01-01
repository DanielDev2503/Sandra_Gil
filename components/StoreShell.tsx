import React from 'react';
import Link from 'next/link';
import { MessageCircle, ArrowRight, Star } from 'lucide-react';
import Header from './Header';
import HeroBannerCarousel from './HeroBannerCarousel';
import SkeletonImage from './SkeletonImage';
import Footer from './Footer';
import CandleFinderQuiz from './CandleFinderQuiz';
import { formatProductTitle, buildProductImageAlt } from '@/lib/catalog-config';
import { getComboMeta } from '@/lib/combos';
import { WHATSAPP_NUMBER } from '@/lib/store-policies';
import { TrackedCtaLink, TrackedProductLink, TrackedWhatsAppLink } from './TrackedWhatsAppLink';
import { HomeQuickAddButton } from './HomeQuickAddButton';
import type { CarouselProduct, GroupedProducts, ColeccionCarousel } from './HomeTypeCarousels';

interface ResenaItem {
  id: string;
  autor: string;
  calificacion: number;
  comentario: string;
  creado_en: string | Date;
  producto?: {
    nombre: string;
    slug: string;
  } | null;
}

interface StoreShellProps {
  groupedProducts: GroupedProducts;
  masVendidos?: CarouselProduct[];
  combos?: CarouselProduct[];
  hasQuizProducts?: boolean;
  colecciones?: ColeccionCarousel[];
  categoryOrder?: (keyof GroupedProducts)[];
  resenas?: ResenaItem[];
}

function getCategoryCover(grouped: GroupedProducts, key: keyof GroupedProducts): string {
  const first = grouped[key]?.find((p) => p.url_imagen);
  return first?.url_imagen || '/logo-sandra.webp';
}

function SimpleHomeCard({
  product,
  badge,
  listName = 'home_bestsellers',
}: {
  product: CarouselProduct;
  badge?: string;
  listName?: string;
}) {
  const title = formatProductTitle(product.nombre);
  const combo = getComboMeta(product.slug);
  const isOut = !product.esBajoPedido && typeof product.stock === 'number' && product.stock <= 0;
  const effectiveBadge = isOut ? 'Agotado' : combo?.savingsBadge || badge;
  const analyticsItem = {
    id: product.id,
    name: title,
    category: product.tipo || undefined,
    price: product.precio ?? 0,
  };

  return (
    <article className="group bg-white rounded-xl border border-stone-200/80 overflow-hidden flex flex-col justify-between transition-shadow hover:shadow-md">
      <div>
        <TrackedProductLink
          href={`/productos/${product.slug}`}
          listName={listName}
          item={analyticsItem}
          prefetch={false}
          className="relative block aspect-square bg-[#EFECE6] overflow-hidden"
        >
          <SkeletonImage
            src={product.url_imagen}
            alt={buildProductImageAlt(product)}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {effectiveBadge && (
            <span
              className={`absolute top-2.5 left-2.5 z-10 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                isOut
                  ? 'bg-stone-800 text-white'
                  : combo
                  ? 'bg-[#2E4A3B] text-white'
                  : 'bg-[#FAF8F5]/95 text-[#5C4018] border border-stone-200'
              }`}
            >
              {effectiveBadge}
            </span>
          )}
        </TrackedProductLink>

        <div className="p-2.5 sm:p-4 space-y-1 sm:space-y-1.5">
          <TrackedProductLink
            href={`/productos/${product.slug}`}
            listName={listName}
            item={analyticsItem}
            prefetch={false}
          >
            <h3 className="font-serif text-sm sm:text-base text-[#2C2A29] leading-snug line-clamp-2 group-hover:text-[#2E4A3B] transition-colors">
              {title}
            </h3>
          </TrackedProductLink>

          <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap">
            <span className="text-sm sm:text-base font-semibold text-[#2C2A29] price-tabular">
              ${(product.precio ?? 0).toLocaleString('es-CO')} COP
            </span>
            {combo && (
              <span className="text-xs text-stone-500 line-through price-tabular">
                ${combo.compareAtPrice.toLocaleString('es-CO')}
              </span>
            )}
          </div>
          {combo && (
            <p className="text-xs text-[#2E4A3B] font-medium">
              Ahorras ${combo.savingsAmount.toLocaleString('es-CO')} · {combo.includedItems.length} beneficios
            </p>
          )}
        </div>
      </div>

      <div className="px-2.5 pb-2.5 sm:px-4 sm:pb-4">
        <HomeQuickAddButton product={product} displayName={title} />
      </div>
    </article>
  );
}

export default function StoreShell({
  groupedProducts,
  masVendidos = [],
  combos = [],
  hasQuizProducts = false,
  resenas = [],
}: StoreShellProps) {
  const categoryTiles = [
    {
      label: 'Velas en Envase',
      hint: 'Aroma duradero en vidrio',
      href: '/catalogo/velas-en-envase',
      image: getCategoryCover(groupedProducts, 'VELA_ENVASE'),
    },
    {
      label: 'Velas Esculpidas',
      hint: 'Figuras y flores a mano',
      href: '/catalogo/velas-esculpidas',
      image: getCategoryCover(groupedProducts, 'VELA_ESCULPIDA'),
    },
    {
      label: 'Wax Melts',
      hint: 'Cera aromática sin pabilo',
      href: '/catalogo/wax-melts',
      image: getCategoryCover(groupedProducts, 'waxmell'),
    },
    {
      label: 'Pebeteros',
      hint: 'Difusores de cerámica',
      href: '/catalogo/pebeteros',
      image: getCategoryCover(groupedProducts, 'pebetero'),
    },
    {
      label: 'Jabones Artesanales',
      hint: 'Glicerina vegetal suave',
      href: '/catalogo/jabones-artesanales',
      image: getCategoryCover(groupedProducts, 'JABON'),
    },
  ];

  const featuredProducts = masVendidos.slice(0, 8);

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-[#FAF8F5]">
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col">
        {/* 1. Hero Editorial Compacto */}
        <HeroBannerCarousel />

        {/* 2. Más Vendidos y Listos para Regalar (visible desde la 1ra pantalla) */}
        {featuredProducts.length > 0 && (
          <section aria-labelledby="home-bestsellers-heading" className="py-4 sm:py-7 bg-[#FAF8F5] border-b border-stone-200/70">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-end justify-between gap-3 mb-3 sm:mb-5">
                <div>
                  <h2 id="home-bestsellers-heading" className="font-serif text-xl sm:text-3xl text-[#2C2A29] leading-tight">
                    Más vendidos y listos para regalar
                  </h2>
                  <p className="hidden sm:block text-sm text-stone-600 mt-1">
                    Piezas disponibles elaboradas a mano en Bogotá.
                  </p>
                </div>
                <TrackedCtaLink
                  href="/catalogo"
                  ctaName="home_bestsellers_view_all"
                  className="text-xs sm:text-sm font-semibold text-[#5C4018] hover:text-[#2E4A3B] inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
                >
                  <span>Ver todo</span>
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                </TrackedCtaLink>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                {featuredProducts.map((product, idx) => (
                  <SimpleHomeCard
                    key={product.id}
                    product={product}
                    listName="home_bestsellers"
                    badge={idx < 2 ? 'Más vendido' : undefined}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 3. Accesos compactos a las 5 categorías */}
        <section aria-labelledby="home-categories-heading" className="py-4 sm:py-5 bg-white border-b border-stone-200/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 id="home-categories-heading" className="sr-only">
              Compra por categoría
            </h2>
            <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-none pb-0.5 lg:grid lg:grid-cols-5 lg:gap-3 lg:overflow-visible">
              {categoryTiles.map((cat) => (
                <TrackedCtaLink
                  key={cat.href}
                  href={cat.href}
                  ctaName={`home_category_tile_${cat.href.split('/').pop()}`}
                  className="group shrink-0 flex items-center gap-2.5 rounded-xl bg-[#FAF8F5] border border-stone-200/80 hover:border-[#2E4A3B] p-1.5 pr-3.5 transition-colors"
                >
                  <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-lg bg-[#EFECE6] overflow-hidden shrink-0">
                    <SkeletonImage
                      src={cat.image}
                      alt={cat.label}
                      sizes="48px"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-sans font-semibold text-xs sm:text-sm text-[#2C2A29] group-hover:text-[#2E4A3B] transition-colors whitespace-nowrap leading-tight">
                      {cat.label}
                    </h3>
                    <p className="hidden xl:block text-[11px] text-stone-500 truncate mt-0.5">
                      {cat.hint}
                    </p>
                  </div>
                </TrackedCtaLink>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Buscador guiado compacto (subido para impulsar descubrimiento) */}
        {hasQuizProducts && <CandleFinderQuiz />}

        {/* 5. Combos y Kits con Ahorro */}
        {combos.length > 0 && (
          <section aria-labelledby="home-combos-heading" className="py-12 sm:py-16 bg-[#F4EFE6]/70 border-y border-stone-200/70">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
                <div>
                  <h2 id="home-combos-heading" className="font-serif text-2xl sm:text-3xl text-[#2C2A29]">
                    Sets y combos con ahorro
                  </h2>
                  <p className="text-base text-stone-600 mt-1">
                    Sets armados con hasta 16% de descuento.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {combos.map((combo) => (
                  <SimpleHomeCard key={combo.id} product={combo} listName="home_combos" />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 5. Único bloque de Eventos, Recordatorios y Regalos Corporativos */}
        <section aria-labelledby="home-events-heading" className="py-14 sm:py-20 bg-[#23201E] text-[#FAF8F5]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-5">
                <h2 id="home-events-heading" className="font-serif text-3xl sm:text-4xl text-[#FAF8F5] leading-tight">
                  Recordatorios para eventos y regalos corporativos
                </h2>
                <p className="text-base text-stone-300 leading-relaxed max-w-xl">
                  Adaptamos nuestros diseños base en color, aroma y etiqueta para bodas, bautizos, baby showers, primeras comuniones y marcas en toda Colombia.
                </p>

                <div className="flex flex-wrap gap-2.5 pt-1 text-sm">
                  <Link href="/recordatorios/bodas" prefetch={false} className="px-4 py-2 rounded-full border border-stone-600 text-stone-200 hover:border-[#F3D9A4] hover:text-white transition-colors">
                    Bodas
                  </Link>
                  <Link href="/recordatorios/bautizos" prefetch={false} className="px-4 py-2 rounded-full border border-stone-600 text-stone-200 hover:border-[#F3D9A4] hover:text-white transition-colors">
                    Bautizos
                  </Link>
                  <Link href="/recordatorios/baby-shower-y-primera-comunion" prefetch={false} className="px-4 py-2 rounded-full border border-stone-600 text-stone-200 hover:border-[#F3D9A4] hover:text-white transition-colors">
                    Baby Shower y Comunión
                  </Link>
                  <Link href="/regalos-corporativos" prefetch={false} className="px-4 py-2 rounded-full border border-stone-600 text-stone-200 hover:border-[#F3D9A4] hover:text-white transition-colors">
                    Corporativos
                  </Link>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <TrackedCtaLink
                    href="/personalizadas"
                    ctaName="home_eventos_personalizadas"
                    className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[46px] rounded-full btn-cta-purchase text-sm font-semibold"
                  >
                    <span>Ver diseños base</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </TrackedCtaLink>
                  <TrackedWhatsAppLink
                    href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                      'Hola Sandra, quiero cotizar recordatorios o regalos corporativos.'
                    )}`}
                    context="home_eventos_section"
                    estimatedValue={96000}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[46px] rounded-full border border-stone-500 text-white hover:bg-stone-800 text-sm font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#F3D9A4]" aria-hidden="true" />
                    <span>Cotizar por WhatsApp</span>
                  </TrackedWhatsAppLink>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-stone-700 bg-stone-800">
                  <SkeletonImage
                    src="/images/taller-bogota.webp"
                    alt="Taller artesanal de Sandra Gil Velas en Bogotá"
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Reseñas reales verificadas (solo visible cuando existen reseñas en Supabase) */}
        {resenas.length > 0 && (
          <section aria-labelledby="home-reviews-heading" className="py-12 sm:py-16 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-xl mx-auto mb-10">
                <h2 id="home-reviews-heading" className="font-serif text-2xl sm:text-3xl text-[#2C2A29]">
                  Lo que opinan quienes ya compraron
                </h2>
                <p className="text-base text-stone-600 mt-2">
                  Reseñas reales publicadas directamente en las fichas de producto.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {resenas.map((rev) => (
                  <article
                    key={rev.id}
                    className="bg-[#FAF8F5] p-6 rounded-xl border border-stone-200/80 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-0.5 text-[#855E16]" aria-label={`${rev.calificacion} de 5 estrellas`}>
                        {Array.from({ length: rev.calificacion || 5 }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-current" aria-hidden="true" />
                        ))}
                      </div>
                      <p className="text-base text-[#2C2A29] leading-relaxed">
                        &ldquo;{rev.comentario}&rdquo;
                      </p>
                    </div>
                    <div className="pt-3 border-t border-stone-200/70">
                      <p className="text-sm font-semibold text-[#2C2A29]">{rev.autor}</p>
                      {rev.producto?.slug && rev.producto?.nombre && (
                        <Link
                          href={`/productos/${rev.producto.slug}`}
                          prefetch={false}
                          className="text-xs text-[#5C4018] hover:text-[#2E4A3B] hover:underline"
                        >
                          {formatProductTitle(rev.producto.nombre)}
                        </Link>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
