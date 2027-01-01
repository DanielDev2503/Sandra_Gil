'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Header from '@/components/Header';
import FormField from '@/components/ui/FormField';
import LiveRegion from '@/components/ui/LiveRegion';
import StarRatingGroup from '@/components/ui/StarRatingGroup';

import Footer from '@/components/Footer';
import { useCart } from '@/context/CartContext';
import {
  Sparkles,
  ChevronDown,
  ChevronUp,
  Star,
  MessageCircle,
  Send,
  Ruler,
  ZoomIn,
  X,
} from 'lucide-react';
import { getComboMeta } from '@/lib/combos';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SkeletonImage from '@/components/SkeletonImage';
import { isSoapProduct } from '@/app/catalogo/CatalogShell';
import AromaDropdownSelector from '@/components/AromaDropdownSelector';
import { DEFAULT_BOTANICAL_AROMAS } from '@/lib/aromas';
import {
  buildProductImageAlt,
  formatProductTitle,
  getCategoryByDbTipo,
} from '@/lib/catalog-config';
import {
  trackAromaSelect,
  trackCtaIntent,
  trackSelectItem,
  trackViewItem,
  trackWhatsAppClick,
} from '@/lib/analytics';
import { sanitizeProductDescriptionHtml } from '@/lib/sanitize-html';

const WA_NUMBER = '573175752029';

interface Variacion {
  id: string;
  nombre: string;
  imagen: string;
  precio: number | null;
}

interface Product {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  tipo?: string | null;
  categoria?: string | null;
  aroma?: string | null;
  material?: string | null;
  dimensiones?: string | null;
  precio: number | null;
  esBajoPedido: boolean;
  stock: number;
  url_imagen: string | null;
  imagenes?: string[];
  activo: boolean;
}

interface Resena {
  id: string;
  producto_id: string;
  autor: string;
  calificacion: number;
  comentario: string;
  creado_en: string | Date;
}

interface ProductDetailShellProps {
  product: Product;
  resenas: Resena[];
  availableAromas?: string[];
  relatedProducts?: Product[];
  variaciones?: Variacion[];
}

// ── Star Rating Display Component ──────────────────────
function StarRatingDisplay({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const sizeClass = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${sizeClass} ${
            star <= Math.round(rating)
              ? 'text-amber-400 fill-current'
              : 'text-stone-300'
          }`}
        />
      ))}
    </div>
  );
}

export default function ProductDetailShell({
  product,
  resenas: initialResenas,
  availableAromas = [],
  relatedProducts = [],
  variaciones = [],
}: ProductDetailShellProps) {
  const { cart, addToCart } = useCart();
  const router = useRouter();

  const isJabon = product.tipo === 'JABON';
  const isSoap = isJabon;
  const tipoNorm = product.tipo?.toLowerCase();
  const isPebetero = tipoNorm === 'pebetero';
  const isWaxMelt = tipoNorm === 'waxmell';
  const category = getCategoryByDbTipo(product.tipo);
  const displayName = formatProductTitle(product.nombre);
  const sanitizedDescription = useMemo(
    () => sanitizeProductDescriptionHtml(product.descripcion),
    [product.descripcion]
  );

  useEffect(() => {
    trackViewItem({
      id: product.id,
      name: displayName,
      category: category.label,
      price: product.precio ?? 0,
    });
  }, [product.id, displayName, category.label, product.precio]);

  const aromasList: string[] = useMemo(() => {
    if (availableAromas && availableAromas.length > 0) {
      return availableAromas;
    }
    return [...DEFAULT_BOTANICAL_AROMAS];
  }, [availableAromas]);

  const defaultAroma = useMemo(() => {
    if (isSoap) return '';
    if (product.aroma && aromasList.includes(product.aroma)) {
      return product.aroma;
    }
    return aromasList[0] || 'Lavanda & Manzanilla';
  }, [isSoap, product.aroma, aromasList]);

  const [userSelectedAroma, setUserSelectedAroma] = useState<string | null>(null);
  const selectedAroma = userSelectedAroma ?? defaultAroma;
  const setSelectedAroma = (aroma: string) => {
    setUserSelectedAroma(aroma);
    trackAromaSelect(aroma, 'product_detail', displayName);
  };

  const [quantity, setQuantity] = useState(1);
  const [activeAccordion, setActiveAccordion] = useState<string | null>('care');
  const [resenas, setResenas] = useState<Resena[]>(initialResenas);
  const [selectedVariation, setSelectedVariation] = useState<Variacion | null>(null);

  // Review form state
  const [reviewAutor, setReviewAutor] = useState('');
  const [reviewCalificacion, setReviewCalificacion] = useState(0);
  const [reviewComentario, setReviewComentario] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewFieldErrors, setReviewFieldErrors] = useState<{
    autor?: string;
    calificacion?: string;
    comentario?: string;
  }>({});
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const reviewAutorRef = useRef<HTMLInputElement>(null);
  const reviewRatingRef = useRef<HTMLInputElement>(null);
  const reviewComentarioRef = useRef<HTMLTextAreaElement>(null);

  // Gallery images
  const galleryImages: string[] =
    product.imagenes && product.imagenes.length > 0
      ? product.imagenes
      : product.url_imagen ? [product.url_imagen] : [];

  const [selectedImage, setSelectedImage] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const comboMeta = useMemo(() => getComboMeta(product.slug), [product.slug]);
  const activeMediaUrl = selectedVariation
    ? selectedVariation.imagen
    : galleryImages[selectedImage] || galleryImages[0] || '/logo-sandra.webp';
  const isVideoUrl = (url: string) => /\.(mp4|webm)(\?|$)/i.test(url);

  // Derived values — no useEffect needed (React best practice)
  const activePrice = selectedVariation?.precio ?? product.precio;
  const activeImage = selectedVariation?.imagen || galleryImages[selectedImage] || product.url_imagen;


  const isBajoPedido = product.esBajoPedido;
  const inCartQty = cart
    .filter((i) => i.id === product.id)
    .reduce((acc, i) => acc + i.cantidad, 0);
  const totalStock = typeof product.stock === 'number' ? product.stock : Infinity;
  const remainingStock = Math.max(0, totalStock - inCartQty);
  const isOutOfStock = !isBajoPedido && totalStock <= 0;
  const isLowStock = !isBajoPedido && !comboMeta && totalStock > 0 && totalStock <= 5;
  const isMaxReached = !isBajoPedido && (quantity >= remainingStock || remainingStock <= 0);


  const hasVariaciones = variaciones.length > 0;

  // Computed average rating
  const avgRating =
    resenas.length > 0
      ? resenas.reduce((sum, r) => sum + r.calificacion, 0) / resenas.length
      : 0;

  const handleBuyNow = () => {
    const productForCart = {
      ...product,
      url_imagen: activeImage || product.url_imagen,
      stock: product.stock,
      esBajoPedido: product.esBajoPedido,
    };
    const qtyToAdd = !isBajoPedido ? Math.min(Math.max(1, quantity), remainingStock) : Math.max(1, quantity);
    addToCart(productForCart, qtyToAdd, selectedAroma, selectedVariation);
    trackCtaIntent('buy_now_pdp', '/checkout');
    router.push('/checkout');
  };

  const handleAddToCart = () => {
    const productForCart = {
      ...product,
      url_imagen: activeImage || product.url_imagen,
      stock: product.stock,
      esBajoPedido: product.esBajoPedido,
    };
    const qtyToAdd = !isBajoPedido ? Math.min(Math.max(1, quantity), remainingStock) : Math.max(1, quantity);
    addToCart(productForCart, qtyToAdd, selectedAroma, selectedVariation);
  };

  const toggleAccordion = (section: string) => {
    setActiveAccordion(activeAccordion === section ? null : section);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess(false);

    const nextFieldErrors: { autor?: string; calificacion?: string; comentario?: string } = {};
    if (!reviewAutor.trim()) {
      nextFieldErrors.autor = 'Ingresa tu nombre.';
    }
    if (reviewCalificacion < 1 || reviewCalificacion > 5) {
      nextFieldErrors.calificacion = 'Selecciona una calificación de 1 a 5 estrellas.';
    }
    if (!reviewComentario.trim()) {
      nextFieldErrors.comentario = 'Escribe un comentario.';
    }

    setReviewFieldErrors(nextFieldErrors);

    if (Object.keys(nextFieldErrors).length > 0) {
      if (nextFieldErrors.autor) {
        reviewAutorRef.current?.focus();
      } else if (nextFieldErrors.calificacion) {
        reviewRatingRef.current?.focus();
      } else if (nextFieldErrors.comentario) {
        reviewComentarioRef.current?.focus();
      }
      return;
    }

    setReviewSubmitting(true);

    try {
      const res = await fetch('/api/resenas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          producto_id: product.id,
          autor: reviewAutor.trim(),
          calificacion: reviewCalificacion,
          comentario: reviewComentario.trim(),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al enviar la reseña.');
      }

      const newResena = await res.json();
      setResenas((prev) => [newResena, ...prev]);
      setReviewAutor('');
      setReviewCalificacion(0);
      setReviewComentario('');
      setReviewSuccess(true);
      setTimeout(() => setReviewSuccess(false), 4000);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error inesperado.';
      setReviewError(message);
    } finally {
      setReviewSubmitting(false);
    }
  };

  const formatDate = (dateStr: string | Date) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Hoy';
    if (diffDays === 1) return 'Ayer';
    if (diffDays < 7) return `Hace ${diffDays} días`;
    if (diffDays < 30) return `Hace ${Math.floor(diffDays / 7)} semana${Math.floor(diffDays / 7) > 1 ? 's' : ''}`;
    return date.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const waLink = `https://wa.me/${WA_NUMBER}?text=Hola%20Sandra,%20me%20interesa%20cotizar%20el%20producto:%20${encodeURIComponent(product.nombre)}`;

  const stockBadge = isOutOfStock ? (
    <span className="text-[11px] text-rose-700 bg-rose-100/70 rounded-full px-2.5 py-0.5 font-medium">Agotado</span>
  ) : remainingStock === 0 ? (
    <span className="text-[11px] text-amber-800 bg-amber-100/80 rounded-full px-2.5 py-0.5 font-medium">
      Máx. en carrito
    </span>
  ) : isLowStock ? (
    <span className="text-[11px] text-amber-800 bg-amber-100 rounded-full px-2.5 py-0.5 font-medium">Últimas {product.stock}</span>
  ) : (
    <span className="text-[11px] text-[#2E4A3B] bg-[#EAF0EC] rounded-full px-2.5 py-0.5 font-semibold">Disponible</span>
  );

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-brand-cream pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <Header />

      <main
        id="main-content"
        tabIndex={-1}
        className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-3 sm:py-6 flex-1"
      >
        {/* Breadcrumb */}
        <div className="mb-3 sm:mb-5 flex items-center gap-2 text-xs text-muted font-sans overflow-x-auto whitespace-nowrap scrollbar-none">
          <Link href="/" className="hover:text-brand-brown transition">Inicio</Link>
          <span>/</span>
          <Link href="/catalogo" className="hover:text-brand-brown transition">Catálogo</Link>
          <span>/</span>
          <Link href={`/catalogo/${category.slug}`} className="hover:text-brand-brown transition">{category.label}</Link>
          <span>/</span>
          <span className="text-stone-600 truncate max-w-[180px] sm:max-w-[250px]">{displayName}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-start">
          {/* Gallery (sticky on desktop so image stays visible alongside buy box) */}
          <div className="lg:col-span-6 lg:sticky lg:top-20 space-y-2.5 sm:space-y-3">
            <div className="aspect-[4/3] sm:aspect-square bg-white rounded-xl overflow-hidden border border-stone-200/80 relative group/gallery">
              {/* Show variation image when selected, otherwise show gallery (with MP4/WebM loop support) */}
              {selectedVariation ? (
                <div className="absolute inset-0 transition-opacity duration-500 ease-in-out" style={{ opacity: 1, zIndex: 10 }}>
                  <SkeletonImage
                    src={selectedVariation.imagen}
                    alt={buildProductImageAlt(product, selectedVariation.nombre)}
                    className="w-full h-full object-cover"
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 600px"
                    priority
                  />
                </div>
              ) : (
                galleryImages.map((imgUrl, idx) => (
                  <div
                    key={idx}
                    className="absolute inset-0 transition-opacity duration-500 ease-in-out"
                    style={{ opacity: selectedImage === idx ? 1 : 0, zIndex: selectedImage === idx ? 10 : 1 }}
                  >
                    {isVideoUrl(imgUrl) ? (
                      <video
                        src={imgUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <SkeletonImage
                        src={imgUrl}
                        alt={buildProductImageAlt(product, `vista ${idx + 1}`)}
                        className="w-full h-full object-cover"
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 600px"
                        priority={idx === 0}
                      />
                    )}
                  </div>
                ))
              )}

              {!isVideoUrl(activeMediaUrl) && (
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label={`Ampliar imagen de ${displayName}`}
                  className="absolute bottom-3 right-3 z-20 p-2.5 rounded-full bg-white/90 hover:bg-white text-[#2C2A29] border border-stone-200 shadow-sm cursor-pointer transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E4A3B]"
                >
                  <ZoomIn className="w-4 h-4" aria-hidden="true" />
                </button>
              )}

              {/* Badge shown ONLY for real status: combo savings, out of stock, or made-to-order */}
              {(comboMeta || isOutOfStock || isBajoPedido) && (
                <div className="absolute top-3 left-3 z-20 px-3 py-1 rounded-full shadow-xs text-xs font-semibold font-sans bg-[#2E4A3B] text-white">
                  {comboMeta
                    ? `Ahorras $${comboMeta.savingsAmount.toLocaleString('es-CO')}`
                    : isOutOfStock
                    ? 'Agotado'
                    : 'Bajo pedido'}
                </div>
              )}
            </div>

            {/* Thumbnails */}
            {galleryImages.length > 1 && (
              <div className="flex sm:grid sm:grid-cols-3 gap-2.5 overflow-x-auto sm:overflow-x-visible pb-1 sm:pb-0 snap-x snap-mandatory scrollbar-none">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`relative aspect-square rounded-lg overflow-hidden bg-white shrink-0 w-16 h-16 sm:w-auto sm:h-auto snap-start transition-all duration-300 cursor-pointer min-h-[44px] ${
                      selectedImage === idx
                        ? 'ring-2 ring-brand-gold ring-offset-2 border-transparent shadow-md scale-[1.02]'
                        : 'border border-stone-200/50 hover:border-stone-300 hover:shadow-sm'
                    }`}
                    aria-label={`Ver imagen ${idx + 1} de ${displayName}`}
                  >
                    <SkeletonImage
                      src={imgUrl}
                      alt={buildProductImageAlt(product, `miniatura ${idx + 1}`)}
                      className={`w-full h-full object-cover transition-all duration-300 ${selectedImage === idx ? '' : 'hover:scale-105'}`}
                      fill
                      sizes="(max-width: 640px) 80px, 120px"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-6">
            <div>
              {/* 1. TÍTULO DEL PRODUCTO */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif text-[#2C2A29] tracking-tight">
                {displayName}
              </h1>
              {!isSoap && product.material && (
                <p className="text-xs text-stone-500 mt-1 mb-2.5">
                  {product.material} · Hecho a mano en Bogotá
                </p>
              )}

              {/* 2. PRESENTACIÓN / SUBTÍTULO (si aplica) */}
              {selectedVariation ? (
                <div className="inline-flex items-center gap-2 mt-1 mb-2 px-3 py-1 bg-[#FAF8F5] border border-[#B88A32]/40 rounded-lg">
                  <Sparkles className="w-3.5 h-3.5 text-[#855E16] shrink-0" />
                  <span className="text-xs sm:text-sm font-medium text-[#2C2A29] font-sans">
                    Variación escogida: <strong className="text-[#5C4018] font-semibold">{selectedVariation.nombre}</strong>
                  </span>
                </div>
              ) : hasVariaciones ? (
                <div className="inline-flex items-center gap-2 mt-1 mb-2 px-3 py-1 bg-stone-50 border border-stone-200/80 rounded-lg">
                  <span className="text-xs text-stone-500 font-sans">
                    Presentación: <strong className="text-stone-700 font-medium">{displayName}</strong>
                  </span>
                </div>
              ) : null}

              {/* 4. PRECIO (Destacado en su propia línea, con ahorro real si es combo) */}
              <div className="mb-3 space-y-2">
                {isBajoPedido ? (
                  <div className="inline-flex items-center gap-2 bg-[#F4EFE6] border border-[#B88A32]/50 px-4 py-2 rounded-full">
                    <MessageCircle className="w-4 h-4 text-[#5C4018] shrink-0" />
                    <span className="text-sm font-semibold text-[#2C2A29] font-sans">Elaboración bajo pedido</span>
                  </div>
                ) : (
                  <div className="flex items-baseline flex-wrap gap-3">
                    <span className="text-3xl sm:text-4xl font-serif font-medium text-[#2C2A29] tracking-tight price-tabular">
                      ${activePrice?.toLocaleString('es-CO')} COP
                    </span>
                    {comboMeta && !selectedVariation && (
                      <>
                        <span className="text-lg text-stone-500 line-through price-tabular">
                          ${comboMeta.compareAtPrice.toLocaleString('es-CO')}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#2E4A3B] text-white text-xs font-semibold">
                          Ahorras ${comboMeta.savingsAmount.toLocaleString('es-CO')} ({comboMeta.savingsBadge})
                        </span>
                      </>
                    )}
                  </div>
                )}

                {comboMeta && (
                  <div className="rounded-xl bg-[#F4EFE6] border border-[#B88A32]/30 p-3.5 text-sm text-[#2C2A29]">
                    <p className="font-semibold mb-1.5">Este kit incluye:</p>
                    <ul className="space-y-1 text-stone-700 list-disc pl-5">
                      {comboMeta.includedItems.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Average rating inline */}
              {resenas.length > 0 && (
                <div className="flex items-center gap-2 mb-3">
                  <StarRatingDisplay rating={avgRating} size="sm" />
                  <span className="text-xs text-stone-500 font-sans">
                    {avgRating.toFixed(1)} / 5.0 · {resenas.length} opinión{resenas.length !== 1 ? 'es' : ''}
                  </span>
                </div>
              )}
            </div>

            {/* 5. DESCRIPCIÓN DEL PRODUCTO */}
            <div 
              className="text-sm sm:text-base text-stone-600 leading-relaxed font-light mb-5 space-y-4 [&>p]:leading-relaxed [&>p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_ul]:my-2.5 [&_li]:text-stone-600 [&>small]:text-xs [&>small]:text-stone-500 [&>small]:block [&>small]:mt-4 [&_small]:text-xs [&_small]:text-stone-500 [&_small]:block [&_small]:mt-4 [&_small]:pt-2.5 [&_small]:border-t [&_small]:border-stone-200"
              dangerouslySetInnerHTML={{ __html: sanitizedDescription }}
            />

            {/* 6. SELECTOR DE AROMA (Oculto en Jabones Artesanales — ENCIMA de los botones de compra) */}
            {!isSoap && (
              <div className="mb-5 space-y-1.5">
                <AromaDropdownSelector
                  aromas={aromasList}
                  selectedAroma={selectedAroma}
                  onSelectAroma={setSelectedAroma}
                  productName={displayName}
                  isJabon={isJabon}
                  tipoProducto={product.tipo}
                />
                {comboMeta && (
                  <p className="text-xs text-stone-600 px-1">
                    El aroma elegido aplica para las piezas aromáticas del kit.
                  </p>
                )}
              </div>
            )}

            {/* 7. SELECTOR DE VARIACIÓN (Miniaturas visuales — encima de los botones) */}
            {hasVariaciones && !isBajoPedido && (
              <div className="mb-5 bg-white rounded-xl border border-stone-200/80 p-4 space-y-3 font-sans">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#2C2A29]">
                  Selecciona tu variación
                </span>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedVariation(null)}
                    aria-label={`Seleccionar variación: ${displayName}`}
                    title={displayName}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E4A3B] focus-visible:ring-offset-2 ${
                      !selectedVariation
                        ? 'border-[#2E4A3B] ring-2 ring-[#2E4A3B]/20'
                        : 'border-stone-200 hover:border-[#B88A32]'
                    }`}
                  >
                    <img
                      src={product.imagenes?.[0] || product.url_imagen || '/logo-sandra.webp'}
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  </button>

                  {variaciones.map((variant) => {
                    const isSelected = selectedVariation?.id === variant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariation(variant)}
                        aria-label={`Seleccionar variación: ${variant.nombre}`}
                        title={variant.nombre}
                        className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E4A3B] focus-visible:ring-offset-2 ${
                          isSelected
                            ? 'border-[#2E4A3B] ring-2 ring-[#2E4A3B]/20'
                            : 'border-stone-200 hover:border-[#B88A32]'
                        }`}
                      >
                        <img
                          src={variant.imagen}
                          alt={variant.nombre}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-stone-600">
                  Seleccionada:{' '}
                  <strong className="font-semibold text-[#2C2A29]">
                    {selectedVariation ? selectedVariation.nombre : displayName}
                  </strong>
                </p>
              </div>
            )}

            {/* 8. BLOQUE DE COMPRA (Cantidad + Estado de Stock UNA SOLA VEZ + CTA Oliva gigante + logos pago/envío) */}
            <div className="space-y-3 mb-6 p-4 sm:p-5 rounded-xl bg-white border border-stone-200/80 font-sans">
              {!isBajoPedido && (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xs uppercase tracking-wider text-stone-600 font-semibold">Cantidad</span>
                    <div className="inline-flex items-center rounded-full border border-stone-300 bg-[#FAF8F5] px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={isOutOfStock || remainingStock <= 0 || quantity <= 1}
                        className="w-8 h-8 flex items-center justify-center text-stone-700 hover:text-[#2C2A29] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        aria-label="Disminuir cantidad"
                      >
                        -
                      </button>
                      <span className="px-3 text-sm font-semibold text-[#2C2A29] price-tabular">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(q + 1, remainingStock))}
                        disabled={isOutOfStock || isMaxReached || remainingStock <= 0}
                        className="w-8 h-8 flex items-center justify-center text-stone-700 hover:text-[#2C2A29] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        aria-label="Aumentar cantidad"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  {stockBadge}
                </div>
              )}

              {!isBajoPedido && remainingStock === 0 && !isOutOfStock && (
                <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5 font-medium">
                  Ya tienes el máximo disponible ({totalStock} uds.) en tu carrito.
                </p>
              )}

              {isBajoPedido ? (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackWhatsAppClick('product_detail_bajo_pedido', displayName)}
                  className="w-full min-h-[52px] rounded-full px-6 font-semibold text-sm btn-cta-purchase flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Cotizar por WhatsApp</span>
                </a>
              ) : (
                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={isOutOfStock || (!isBajoPedido && remainingStock <= 0)}
                    className="w-full min-h-[52px] rounded-full px-6 font-semibold text-base btn-cta-purchase flex items-center justify-center cursor-pointer disabled:bg-stone-300 disabled:text-stone-600 disabled:cursor-not-allowed shadow-sm"
                  >
                    {isOutOfStock ? 'Agotado' : remainingStock <= 0 ? 'Máximo en carrito' : 'Agregar al carrito'}
                  </button>
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    disabled={isOutOfStock || (!isBajoPedido && remainingStock <= 0)}
                    className="w-full min-h-[44px] rounded-full px-6 font-semibold text-sm bg-white border border-stone-300 text-[#2C2A29] hover:border-[#2E4A3B] hover:text-[#2E4A3B] transition-colors flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Comprar ahora
                  </button>
                </div>
              )}

              {/* Tira consolidada de pago, envío y ayuda (única en la columna) */}
              {!isBajoPedido && (
                <div className="pt-3 border-t border-stone-200/70 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-1.5" aria-label="Medios de pago y transportadora">
                    {['Wompi', 'Bancolombia', 'Nequi', 'Daviplata', 'PSE', 'Visa / Mastercard', 'Servientrega'].map((label) => (
                      <span
                        key={label}
                        className="px-2 py-1 rounded border border-stone-200 bg-[#FAF8F5] text-[11px] font-medium text-stone-700"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    <strong>Envío gratis</strong> en Bogotá y Sabana · Entrega en <strong>4 a 6 días hábiles</strong> entre elaboración y envío (varía según temporada) · Tarjeta dedicatoria sin costo al anotarlo en el pedido.
                  </p>
                  <a
                    href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                      `Hola Sandra, quiero comprar "${displayName}"${
                        !isSoap && selectedAroma ? ` (aroma: ${selectedAroma})` : ''
                      }${
                        activePrice ? ` - $${activePrice.toLocaleString('es-CO')} COP` : ''
                      }. ¿Me confirmas disponibilidad o envío hoy?`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackWhatsAppClick(
                        'product_detail_direct_assist',
                        displayName,
                        activePrice ?? undefined
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C4018] hover:text-[#2E4A3B] underline underline-offset-4"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>¿Dudas o envío express hoy en Bogotá? Escríbenos por WhatsApp</span>
                  </a>
                </div>
              )}
            </div>

            {/* 9. FICHA TÉCNICA (Dimensiones, Peso y Duración solo en piezas individuales) */}
            <div className="mb-6 bg-white p-4 rounded-xl border border-stone-200/80 font-sans">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-[#F4EFE6] text-[#855E16] shrink-0">
                  <Ruler className="w-4 h-4" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 w-full text-sm">
                  <div>
                    <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                      Dimensiones
                    </span>
                    <span className="font-medium text-[#2C2A29]">
                      {product.dimensiones || 'Tamaño artesanal estándar'}
                    </span>
                  </div>
                  {!isSoap && !isPebetero && !comboMeta && (
                    <div>
                      <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                        Peso / Duración aprox.
                      </span>
                      <span className="font-medium text-[#2C2A29]">
                        {isWaxMelt ? '80–120 g · hasta 30 h' : '150–250 g · 30–45 h de quemado'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 10. CONSEJOS DE CUIDADO & SEGURIDAD (Solo Velas) */}
            {tipoNorm !== 'jabon' && tipoNorm !== 'pebetero' && tipoNorm !== 'waxmell' && (
              <div className="mb-6 border border-stone-200 rounded-xl overflow-hidden bg-white font-sans text-sm">
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion('care')}
                    className="w-full px-4 sm:px-5 py-3.5 sm:py-4 min-h-[44px] flex items-center justify-between font-semibold text-[#2C2A29] hover:bg-stone-50/50 transition text-left cursor-pointer"
                  >
                    <span className="text-sm">Cuidados y seguridad</span>
                    {activeAccordion === 'care' ? (
                      <ChevronUp className="w-4 h-4 text-stone-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-stone-500 shrink-0" />
                    )}
                  </button>
                  {activeAccordion === 'care' && (
                    <div className="px-4 sm:px-5 pb-4 sm:pb-5">
                      <div className="text-sm text-stone-600 leading-relaxed space-y-2">
                        <ul className="list-disc pl-5 space-y-1.5">
                          <li><strong>Pabilo a 5 mm:</strong> Recórtalo antes de cada encendido.</li>
                          <li><strong>Máximo 2 horas continuas:</strong> Deja enfriar antes de volver a encender.</li>
                          <li><strong>Superficie segura:</strong> Usa siempre una base plana resistente al calor.</li>
                          <li><strong>Precaución:</strong> Mantén fuera del alcance de niños, mascotas y corrientes de aire.</li>
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── REVIEWS SECTION (sin doble aviso cuando está vacío) ── */}
        <section className="mt-12 sm:mt-16 pt-8 border-t border-stone-200">
          <div className="text-center mb-8">
            <h2 className="text-xl sm:text-2xl font-serif text-[#2C2A29]">Opiniones de clientes</h2>
            {resenas.length > 0 ? (
              <div className="flex items-center justify-center gap-1 mt-2">
                <StarRatingDisplay rating={avgRating} size="md" />
                <span className="text-xs font-semibold text-stone-700 ml-2">
                  {avgRating.toFixed(1)} / 5.0 · {resenas.length} opinión{resenas.length !== 1 ? 'es' : ''}
                </span>
              </div>
            ) : (
              <p className="text-sm text-stone-600 mt-1.5 font-sans">
                ¿Ya tienes esta vela? Déjanos tu opinión.
              </p>
            )}
          </div>

          {/* Review Form */}
          <div className="max-w-xl mx-auto mb-10 sm:mb-12">
            <div className="bg-white rounded-xl border border-stone-200/80 p-4 sm:p-6">
              <h3 className="text-sm font-semibold text-stone-800 font-sans mb-4">
                {resenas.length === 0 ? 'Sé el primero en compartir tu experiencia' : 'Deja tu opinión'}
              </h3>

              <form onSubmit={handleSubmitReview} noValidate className="space-y-4">
                <FormField
                  id="review-autor"
                  label="Tu nombre"
                  required
                  error={reviewFieldErrors.autor}
                  labelClassName="block text-xs font-medium text-stone-600 mb-1 font-sans"
                  errorClassName="text-xs text-red-600 mt-1 font-sans"
                >
                  {(fieldProps) => (
                    <input
                      ref={reviewAutorRef}
                      type="text"
                      autoComplete="name"
                      value={reviewAutor}
                      onChange={(e) => {
                        setReviewAutor(e.target.value);
                        if (reviewFieldErrors.autor) {
                          setReviewFieldErrors((prev) => ({ ...prev, autor: undefined }));
                        }
                      }}
                      placeholder="Ej: María García"
                      className={`w-full px-3.5 py-3 border rounded-lg text-base sm:text-sm min-h-[44px] font-sans text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#2E4A3B]/25 focus:border-[#2E4A3B] transition bg-white ${
                        reviewFieldErrors.autor ? 'border-red-400' : 'border-stone-300'
                      }`}
                      {...fieldProps}
                    />
                  )}
                </FormField>

                <StarRatingGroup
                  legend="Calificación"
                  value={reviewCalificacion}
                  onChange={(rating) => {
                    setReviewCalificacion(rating);
                    if (reviewFieldErrors.calificacion) {
                      setReviewFieldErrors((prev) => ({ ...prev, calificacion: undefined }));
                    }
                  }}
                  required
                  error={reviewFieldErrors.calificacion}
                  firstInputRef={reviewRatingRef}
                />

                <FormField
                  id="review-comentario"
                  label="Tu comentario"
                  required
                  error={reviewFieldErrors.comentario}
                  labelClassName="block text-xs font-medium text-stone-600 mb-1 font-sans"
                  errorClassName="text-xs text-red-600 mt-1 font-sans"
                >
                  {(fieldProps) => (
                    <textarea
                      ref={reviewComentarioRef}
                      value={reviewComentario}
                      onChange={(e) => {
                        setReviewComentario(e.target.value);
                        if (reviewFieldErrors.comentario) {
                          setReviewFieldErrors((prev) => ({ ...prev, comentario: undefined }));
                        }
                      }}
                      placeholder="¿Qué te pareció el producto? Cuéntanos tu experiencia..."
                      rows={3}
                      className={`w-full px-3.5 py-3 border rounded-lg text-base sm:text-sm font-sans text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#2E4A3B]/25 focus:border-[#2E4A3B] transition bg-white resize-none ${
                        reviewFieldErrors.comentario ? 'border-red-400' : 'border-stone-300'
                      }`}
                      {...fieldProps}
                    />
                  )}
                </FormField>

                <LiveRegion role="alert" politeness="assertive">
                  {reviewError ? (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 font-sans">
                      {reviewError}
                    </p>
                  ) : null}
                </LiveRegion>

                <LiveRegion role="status" politeness="polite">
                  {reviewSuccess ? (
                    <p className="text-xs text-[#2E4A3B] bg-[#EAF0EC] border border-[#2E4A3B]/20 rounded-lg px-3 py-2 font-sans font-medium">
                      ¡Gracias por tu opinión! Tu reseña ha sido publicada.
                    </p>
                  ) : null}
                </LiveRegion>

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="w-full py-3.5 min-h-[46px] btn-cta-purchase text-sm font-semibold rounded-full shadow-sm cursor-pointer disabled:bg-stone-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {reviewSubmitting ? 'Enviando...' : 'Publicar Opinión'}
                </button>
              </form>
            </div>
          </div>

          {/* Reviews List (only shown when real reviews exist — no duplicate empty message) */}
          {resenas.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 font-sans">
              {resenas.map((review) => (
                <div key={review.id} className="bg-white p-4 sm:p-6 rounded-xl border border-stone-200/70 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-stone-800">{review.autor}</p>
                      </div>
                      <span className="text-xs text-muted">{formatDate(review.creado_en)}</span>
                    </div>
                    <StarRatingDisplay rating={review.calificacion} size="sm" />
                    <p className="text-sm text-stone-700 leading-relaxed">&ldquo;{review.comentario}&rdquo;</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Related Products Section */}
        {relatedProducts && relatedProducts.length > 0 && (
          <section className="mt-16 sm:mt-24 pt-10 border-t border-stone-200">
            <div className="text-center mb-8 sm:mb-12">
              <span className="text-xs uppercase tracking-widest text-brand-gold font-bold font-sans">Recomendado para ti</span>
              <h2 className="text-2xl sm:text-3xl font-serif text-stone-900 mt-1">Productos que te pueden interesar</h2>
              <div className="w-12 h-[1px] bg-brand-gold mx-auto mt-3 sm:mt-4"></div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((p) => {
                const soap = isSoapProduct(p);
                const displayImage = p.imagenes && p.imagenes.length > 0 ? p.imagenes[0] : p.url_imagen;

                return (
                  <div
                    key={p.id}
                    className="relative group bg-white rounded-xl border border-stone-200/80 overflow-hidden flex flex-col h-full hover:shadow-md transition-all focus-within:ring-2 focus-within:ring-[#2E4A3B] focus-within:ring-offset-2"
                  >
                    <div className="relative aspect-square block overflow-hidden bg-[#EFECE6]">
                      <SkeletonImage
                        src={displayImage ?? ''}
                        alt={buildProductImageAlt(p)}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 25vw"
                      />
                      <div className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-xs px-2.5 py-0.5 rounded-full border border-stone-200 pointer-events-none">
                        <span className="text-[11px] font-semibold text-stone-700">
                          {soap ? 'Jabón' : p.tipo?.toLowerCase() === 'pebetero' ? 'Pebetero' : p.tipo?.toLowerCase() === 'waxmell' ? 'Wax Melt' : p.esBajoPedido ? 'Especial' : 'Vela'}
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-serif font-medium text-[#2C2A29] text-sm sm:text-base line-clamp-2">
                          <Link
                            href={`/productos/${p.slug}`}
                            onClick={() =>
                              trackSelectItem('related_products', {
                                id: p.id,
                                name: formatProductTitle(p.nombre),
                                category: p.tipo || undefined,
                                price: p.precio ?? 0,
                              })
                            }
                            className="after:absolute after:inset-0 after:z-10 group-hover:text-[#2E4A3B] transition-colors focus-visible:outline-none"
                          >
                            {formatProductTitle(p.nombre)}
                          </Link>
                        </h3>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-stone-100 flex justify-between items-center font-sans">
                        {p.esBajoPedido ? (
                          <span className="text-xs font-semibold text-[#5C4018]">Bajo pedido</span>
                        ) : (
                          <span className="text-sm font-semibold text-[#2C2A29] price-tabular">
                            ${p.precio?.toLocaleString('es-CO')} COP
                          </span>
                        )}

                        <span
                          aria-hidden="true"
                          className="text-xs font-semibold text-[#5C4018] group-hover:text-[#2E4A3B] transition"
                        >
                          Ver más →
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>


      <Footer />

      {/* Fixed Mobile Buy Bar (Price + 1 wide CTA min 48px height) */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] font-sans">
        {isBajoPedido ? (
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackWhatsAppClick('product_detail_mobile_bar', displayName)}
            className="w-full min-h-[48px] rounded-full px-6 font-semibold text-sm btn-cta-purchase flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Cotizar por WhatsApp</span>
          </a>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="shrink-0">
              <span className="text-[11px] text-stone-500 block leading-none">Precio</span>
              <span className="text-lg font-bold text-[#2C2A29] price-tabular leading-tight">
                ${activePrice?.toLocaleString('es-CO')}
              </span>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock || (!isBajoPedido && remainingStock <= 0)}
              className="flex-1 min-h-[48px] rounded-full px-5 text-sm font-semibold btn-cta-purchase flex items-center justify-center cursor-pointer disabled:bg-stone-300 disabled:text-stone-600 disabled:cursor-not-allowed shadow-sm"
            >
              {isOutOfStock ? 'Agotado' : remainingStock <= 0 ? 'Máximo en carrito' : 'Agregar al carrito'}
            </button>
          </div>
        )}
      </div>

      {/* Interactive Image Zoom Lightbox */}
      {zoomOpen && !isVideoUrl(activeMediaUrl) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada de ${displayName}`}
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Cerrar imagen ampliada"
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white text-[#2C2A29] hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
          <img
            src={activeMediaUrl}
            alt={buildProductImageAlt(product, 'vista ampliada')}
            className="max-w-full max-h-[88vh] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
