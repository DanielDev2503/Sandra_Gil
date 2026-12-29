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
  Truck,
  CreditCard,
  MessageCircle,
  Send,
  Ruler,
  Check,
} from 'lucide-react';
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
  const { cart, addToCart, clearCart } = useCart();
  const router = useRouter();

  const isVela = product.tipo === 'VELA' || product.tipo === 'VELA_ENVASE' || product.tipo === 'VELA_ESCULPIDA';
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
  const isLowStock = !isBajoPedido && totalStock > 0 && totalStock <= 15;
  const isMaxReached = !isBajoPedido && (quantity >= remainingStock || remainingStock <= 0);


  const hasVariaciones = variaciones.length > 0;

  // Computed average rating
  const avgRating =
    resenas.length > 0
      ? resenas.reduce((sum, r) => sum + r.calificacion, 0) / resenas.length
      : 0;

  const handleBuyNow = () => {
    clearCart();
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
    <span className="text-[10px] text-rose-700 bg-rose-100/70 rounded-full px-2 py-0.5 font-medium">Agotado</span>
  ) : remainingStock === 0 ? (
    <span className="text-[10px] text-amber-800 bg-amber-100/80 rounded-full px-2.5 py-0.5 font-medium">
      Máx. en carrito
    </span>
  ) : isLowStock ? (
    <span className="text-[10px] text-amber-700 bg-amber-100/60 rounded-full px-2 py-0.5 font-medium animate-pulse">Últimas {product.stock}</span>
  ) : (
    <span className="text-[10px] text-emerald-700 bg-emerald-100/60 rounded-full px-2 py-0.5 font-medium">En Stock</span>
  );

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-brand-cream pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <Header />

      <main
        id="main-content"
        tabIndex={-1}
        className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-12 flex-1"
      >
        {/* Breadcrumb */}
        <div className="mb-6 sm:mb-8 flex items-center gap-2 text-xs text-stone-400 font-sans overflow-x-auto whitespace-nowrap scrollbar-none">
          <Link href="/" className="hover:text-brand-brown transition">Inicio</Link>
          <span>/</span>
          <Link href="/catalogo" className="hover:text-brand-brown transition">Catálogo</Link>
          <span>/</span>
          <Link href={`/catalogo/${category.slug}`} className="hover:text-brand-brown transition">{category.label}</Link>
          <span>/</span>
          <span className="text-stone-600 truncate max-w-[180px] sm:max-w-[250px]">{displayName}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-3 sm:space-y-4">
            <div className="aspect-square bg-white rounded-lg overflow-hidden border border-stone-200/60 shadow-xs relative">
              {/* Show variation image when selected, otherwise show gallery */}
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
                    <SkeletonImage
                      src={imgUrl}
                      alt={buildProductImageAlt(product, `vista ${idx + 1}`)}
                      className="w-full h-full object-cover"
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 600px"
                      priority={idx === 0}
                    />
                  </div>
                ))
              )}

              {/* Badge */}
              <div className="absolute top-3 left-3 z-20 bg-white/95 backdrop-blur-xs px-3 py-1 rounded-full shadow-xs border border-stone-100 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                <span className="text-[10px] font-bold text-stone-700 uppercase tracking-widest font-sans">
                  {isSoap ? 'Jabón Artesanal' : isPebetero ? 'Pebetero Artesanal' : isWaxMelt ? 'Wax Melt Artesanal' : isBajoPedido ? 'Elaboración Bajo Pedido' : 'Hecho a Mano en Bogotá'}
                </span>
              </div>
            </div>

            {/* Thumbnails */}
            {galleryImages.length > 1 && (
              <div className="flex sm:grid sm:grid-cols-3 gap-3 overflow-x-auto sm:overflow-x-visible pb-2 sm:pb-0 snap-x snap-mandatory scrollbar-none">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`relative aspect-square rounded-md overflow-hidden bg-white shrink-0 w-20 sm:w-auto snap-start transition-all duration-300 cursor-pointer min-h-[44px] ${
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
              <span className="text-xs uppercase tracking-widest text-brand-gold font-bold font-sans block mb-1">
                {isSoap ? 'Cosmética Artesanal Natural' : isPebetero ? 'Pebeteros & Difusores' : isWaxMelt ? 'Aromaterapia sin Pabilo' : isBajoPedido ? 'Vela Personalizada · Bajo Pedido' : 'Colección Artesanal Exclusiva'}
              </span>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif text-stone-900 tracking-tight mb-1">
                {displayName}
              </h1>

              {/* 2. PRESENTACIÓN / SUBTÍTULO (si aplica) */}
              {selectedVariation ? (
                <div className="inline-flex items-center gap-2 mt-1 mb-2 px-3 py-1 bg-[#FAF8F5] border border-[#B88A32]/40 rounded-lg shadow-2xs">
                  <Sparkles className="w-3.5 h-3.5 text-[#B88A32] shrink-0" />
                  <span className="text-xs sm:text-sm font-medium text-stone-800 font-sans">
                    Variación escogida: <strong className="text-[#B88A32] font-semibold">{selectedVariation.nombre}</strong>
                  </span>
                </div>
              ) : hasVariaciones ? (
                <div className="inline-flex items-center gap-2 mt-1 mb-2 px-3 py-1 bg-stone-50 border border-stone-200/80 rounded-lg">
                  <span className="text-xs text-stone-500 font-light font-sans">
                    Presentación: <strong className="text-stone-700 font-medium">Edición Principal / Base</strong>
                  </span>
                </div>
              ) : null}

              {/* 3. BADGE DE MATERIAL */}
              {!isSoap && product.material && (
                <div className="mb-2">
                  <span className="inline-block text-[10px] sm:text-xs uppercase tracking-wider font-medium text-stone-600 bg-stone-100/90 border border-stone-200/60 rounded-full px-3 py-0.5">
                    {product.material}
                  </span>
                </div>
              )}

              {/* 4. PRECIO (Destacado en su propia línea) */}
              <div className="mb-3">
                {isBajoPedido ? (
                  <div className="inline-flex items-center gap-2 bg-amber-50/80 border border-amber-300/80 px-4 py-2 rounded-full">
                    <MessageCircle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span className="text-xs sm:text-sm font-semibold text-amber-900 font-sans">Elaboración Bajo Pedido</span>
                  </div>
                ) : (
                  <span className="text-2xl sm:text-3xl md:text-4xl font-serif font-light text-stone-900 tracking-tight transition-all duration-300">
                    ${activePrice?.toLocaleString('es-CO')} COP
                  </span>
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

            {/* 6. BOTONES DE ACCIÓN (Comprar / Añadir / WhatsApp) */}
            {!isBajoPedido && (
              <div className="lg:hidden flex flex-wrap items-center gap-2 mb-4 font-sans">
                {stockBadge}
                {remainingStock === 0 && !isOutOfStock && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg p-2 font-medium w-full">
                    Ya tienes el máximo disponible ({totalStock} uds.) en tu carrito.
                  </p>
                )}
              </div>
            )}
            <div className="hidden lg:block space-y-3 mb-6 p-4 rounded-2xl bg-stone-50/70 border border-stone-200/60 font-sans">
              {/* Selector de cantidad y stock */}
              {!isBajoPedido && (
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-stone-500 font-medium">Cantidad</span>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-full border border-stone-300 bg-white px-2 py-0.5">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={isOutOfStock || remainingStock <= 0 || quantity <= 1}
                        className="p-1 min-w-[28px] text-stone-600 hover:text-stone-900 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        aria-label="Disminuir cantidad"
                      >
                        -
                      </button>
                      <span className="px-3 text-xs font-medium text-stone-800">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(q + 1, remainingStock))}
                        disabled={isOutOfStock || isMaxReached || remainingStock <= 0}
                        className="p-1 min-w-[28px] text-stone-600 hover:text-stone-900 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        aria-label="Aumentar cantidad"
                      >
                        +
                      </button>
                    </div>
                    {stockBadge}
                  </div>
                </div>
              )}

              {/* Aviso discreto cuando ya se tiene el máximo en carrito */}
              {!isBajoPedido && remainingStock === 0 && !isOutOfStock && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg p-2 font-medium">
                  Ya tienes el máximo disponible ({totalStock} uds.) en tu carrito.
                </p>
              )}

              {/* Botones principales */}
              {isBajoPedido ? (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackWhatsAppClick('product_detail_bajo_pedido', displayName)}
                  className="w-full rounded-full py-3.5 px-6 font-semibold text-xs sm:text-sm tracking-wider uppercase bg-amber-50/90 border border-amber-300/80 text-amber-950 hover:bg-amber-100 transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-98"
                >
                  <MessageCircle className="w-4 h-4 text-amber-800 shrink-0" />
                  <span>Cotiza por WhatsApp</span>
                </a>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    disabled={isOutOfStock || (!isBajoPedido && remainingStock <= 0)}
                    className="w-full rounded-full py-3.5 px-6 font-semibold text-xs sm:text-sm tracking-wider uppercase text-white bg-[#B8862D] hover:bg-[#A37424] active:bg-[#91651D] shadow-sm hover:shadow transition-all duration-200 flex items-center justify-center cursor-pointer active:scale-98 disabled:bg-stone-300 disabled:text-stone-500 disabled:cursor-not-allowed"
                  >
                    {isOutOfStock ? 'Agotado' : 'Comprar Ahora'}
                  </button>
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={isOutOfStock || (!isBajoPedido && remainingStock <= 0)}
                    className="w-full rounded-full py-3.5 px-6 font-semibold text-xs sm:text-sm tracking-wider uppercase bg-white border border-stone-300 text-stone-800 hover:border-[#B8862D] hover:text-[#B8862D] shadow-sm transition-all duration-200 flex items-center justify-center cursor-pointer active:scale-98 disabled:border-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed"
                  >
                    {isOutOfStock ? 'Agotado' : !isBajoPedido && remainingStock <= 0 ? 'Sin Stock Disp.' : 'Añadir al Carrito'}
                  </button>
                </div>
              )}
            </div>

            {/* 7. SELECTOR DE AROMA (Oculto en Jabones Artesanales) */}
            {!isSoap && (
              <div className="mb-6">
                <AromaDropdownSelector
                  aromas={aromasList}
                  selectedAroma={selectedAroma}
                  onSelectAroma={setSelectedAroma}
                  productName={displayName}
                  isJabon={isJabon}
                  tipoProducto={product.tipo}
                />
              </div>
            )}

            {/* 8. SELECTOR DE VARIACIÓN (Miniaturas visuales) */}
            {hasVariaciones && !isBajoPedido && (
              <div className="mb-6 bg-white rounded-xl border border-stone-200/80 p-4 sm:p-5 space-y-3 shadow-xs font-sans">
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-800 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-brand-gold shrink-0" />
                  <span>Selecciona tu Variación:</span>
                </label>

                <div className="flex flex-wrap gap-3 my-3">
                  {/* Opción Base */}
                  <button
                    type="button"
                    onClick={() => setSelectedVariation(null)}
                    aria-label={`Seleccionar variación: Edición Base (${product.nombre})`}
                    title={`Edición Base (${product.nombre})`}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 transition-all duration-200 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 cursor-pointer ${
                      !selectedVariation
                        ? 'border-stone-900 ring-2 ring-stone-900/20 shadow-md scale-105'
                        : 'border-stone-200/90 hover:border-amber-400 hover:scale-[1.02] opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={product.imagenes?.[0] || product.url_imagen || '/logo-sandra.webp'}
                      alt={`Edición Base ${product.nombre}`}
                      className="w-full h-full object-cover"
                    />
                    {!selectedVariation && (
                      <div className="absolute inset-0 bg-stone-950/10 pointer-events-none" />
                    )}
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
                        className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 transition-all duration-200 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 cursor-pointer ${
                          isSelected
                            ? 'border-stone-900 ring-2 ring-stone-900/20 shadow-md scale-105'
                            : 'border-stone-200/90 hover:border-amber-400 hover:scale-[1.02] opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={variant.imagen}
                          alt={variant.nombre}
                          className="w-full h-full object-cover"
                        />
                        {isSelected && (
                          <div className="absolute inset-0 bg-stone-950/10 pointer-events-none" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Preservar la confirmación textual inferior */}
                <p className="text-xs text-stone-600 mt-2 flex items-center gap-1.5 font-light">
                  <span className="text-amber-600 font-medium">✓</span>
                  <span>Variación seleccionada:</span>
                  <strong className="font-medium text-stone-900">
                    {selectedVariation ? selectedVariation.nombre : `Edición Base (${product.nombre})`}
                  </strong>
                </p>
              </div>
            )}

            {/* 9. TARJETA DE DIMENSIONES + NOTA ACLARATORIA */}
            <div className="mb-6 bg-white p-4 rounded-xl border border-stone-200/80 shadow-xs font-sans">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-amber-50 text-brand-gold shrink-0">
                  <Ruler className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
                    Dimensiones del Producto
                  </span>
                  <span className="text-sm font-semibold text-stone-900">
                    {product.dimensiones || 'Tamaño Estándar Artesanal'}
                  </span>
                </div>
              </div>
              <p className="text-xs text-stone-500/90 font-light mt-2 italic">
                * Nota: Las dimensiones reales corresponden a las especificadas en esta tarjeta técnica. Por favor, no tome como referencia visual las proporciones de las imágenes ilustrativas.
              </p>
            </div>

            {/* 10. CONSEJOS DE CUIDADO & SEGURIDAD (Solo Velas) */}
            {tipoNorm !== 'jabon' && tipoNorm !== 'pebetero' && tipoNorm !== 'waxmell' && (
              <div className="mb-6 border border-stone-200 rounded-sm overflow-hidden bg-white font-sans text-sm">
                <div>
                  <button
                    type="button"
                    onClick={() => toggleAccordion('care')}
                    className="w-full px-4 sm:px-5 py-3.5 sm:py-4 min-h-[44px] flex items-center justify-between font-semibold text-stone-800 hover:bg-stone-50/50 transition text-left cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm">Consejos de Cuidado & Seguridad</span>
                    {activeAccordion === 'care' ? (
                      <ChevronUp className="w-4 h-4 text-stone-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-stone-500 shrink-0" />
                    )}
                  </button>
                  {activeAccordion === 'care' && (
                    <div className="px-4 sm:px-5 pb-4 sm:pb-5">
                      <div className="text-xs text-stone-600 leading-relaxed font-light space-y-2.5">
                        <p className="font-medium text-stone-800">Para aprovechar al máximo tu producto artesanal:</p>
                        <ul className="list-disc pl-4 space-y-1.5">
                          <li><strong>Pabilo Corto:</strong> Recorta el pabilo a 5 mm antes de cada encendido.</li>
                          <li><strong>Tiempo Máximo:</strong> No dejar la vela encendida por más de 2 horas continuas.</li>
                          <li><strong>Superficie Segura:</strong> Encender siempre sobre una superficie plana y resistente al calor.</li>
                          <li><strong>Precaución:</strong> Mantener fuera del alcance de niños, mascotas y materiales inflamables.</li>
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Trust badges */}
            {/* Garantía de Compra Rápida (móvil + escritorio, venta directa) */}
            {!isBajoPedido && (
              <div className="mb-5 p-4 rounded-xl bg-[#F4EFE6]/80 border border-[#B88A32]/35 space-y-2.5 font-sans text-xs">
                <p className="font-serif text-sm font-medium text-[#4A3210]">
                  Compra rápida y protegida
                </p>
                <ul className="space-y-1.5 text-[11px] sm:text-xs text-[#5C4018]">
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#855E16] shrink-0 mt-0.5" aria-hidden="true" />
                    <span><strong>Envío GRATIS</strong> en Bogotá D.C. y Sabana ($0 COP).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#855E16] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Entrega 24–48h o <strong>Express el mismo día</strong> en Bogotá.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#855E16] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Pagos protegidos Wompi: <strong>Nequi, Daviplata, PSE y Tarjeta</strong>.</span>
                  </li>
                </ul>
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
                  className="inline-flex items-center gap-1.5 pt-1 text-[11px] font-semibold text-[#855E16] hover:text-[#4A3210] underline underline-offset-4 decoration-[#B88A32]/60"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>¿Tienes dudas o necesitas envío hoy? Escríbenos por WhatsApp</span>
                </a>
              </div>
            )}

            <div className="space-y-3 pt-4 border-t border-stone-200 font-sans text-xs">
              <div className="bg-white p-3.5 rounded-sm border border-stone-200/50 flex gap-3 items-start">
                <CreditCard className="w-4 h-4 text-brand-gold mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-stone-800">Transacción 100% Segura</p>
                  <p className="text-[10px] text-stone-500 leading-relaxed mt-0.5">Procesado por Wompi (Bancolombia). Aceptamos Nequi, PSE y Tarjetas de Crédito.</p>
                </div>
              </div>
              <div className="bg-white p-3.5 rounded-sm border border-stone-200/50 flex gap-3 items-start">
                <Truck className="w-4 h-4 text-brand-gold mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-stone-800">Envíos Seguros con Servientrega</p>
                  <p className="text-[10px] text-stone-500 leading-relaxed mt-0.5">Despachos locales y nacionales con empaque reforzado contra impactos.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── REVIEWS SECTION ──────────────────────────────── */}
        <section className="mt-12 sm:mt-20 pt-8 sm:pt-10 border-t border-stone-200">
          <div className="text-center mb-8 sm:mb-10">
            <span className="text-xs uppercase tracking-widest text-brand-gold font-bold font-sans">Opiniones de Clientes</span>
            <h2 className="text-xl sm:text-2xl font-serif text-stone-900 mt-1">Lo Que Dicen de Este Producto</h2>
            {resenas.length > 0 ? (
              <div className="flex items-center justify-center gap-1 mt-2">
                <StarRatingDisplay rating={avgRating} size="md" />
                <span className="text-xs font-semibold text-stone-700 ml-2">
                  {avgRating.toFixed(1)} / 5.0 · {resenas.length} opinión{resenas.length !== 1 ? 'es' : ''}
                </span>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-stone-400 mt-2 font-sans">Aún no hay opiniones para este producto.</p>
            )}
          </div>

          {/* Review Form */}
          <div className="max-w-xl mx-auto mb-10 sm:mb-12">
            <div className="bg-white rounded-lg border border-stone-200/60 p-4 sm:p-6 shadow-xs">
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
                      className={`w-full px-3.5 py-3 border rounded-sm text-base sm:text-sm min-h-[44px] font-sans text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-gold/40 focus:border-brand-gold transition bg-white ${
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
                      className={`w-full px-3.5 py-3 border rounded-sm text-base sm:text-sm font-sans text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-gold/40 focus:border-brand-gold transition bg-white resize-none ${
                        reviewFieldErrors.comentario ? 'border-red-400' : 'border-stone-300'
                      }`}
                      {...fieldProps}
                    />
                  )}
                </FormField>

                <LiveRegion role="alert" politeness="assertive">
                  {reviewError ? (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-sm px-3 py-2 font-sans">
                      {reviewError}
                    </p>
                  ) : null}
                </LiveRegion>

                <LiveRegion role="status" politeness="polite">
                  {reviewSuccess ? (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-sm px-3 py-2 font-sans font-medium">
                      ¡Gracias por tu opinión! Tu reseña ha sido publicada.
                    </p>
                  ) : null}
                </LiveRegion>

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="w-full py-3.5 min-h-[44px] bg-brand-brown hover:bg-brand-gold text-white text-xs uppercase tracking-widest font-bold rounded-full shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer disabled:bg-stone-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 active:scale-98"
                >
                  <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {reviewSubmitting ? 'Enviando...' : 'Publicar Opinión'}
                </button>
              </form>
            </div>
          </div>

          {/* Reviews List */}
          {resenas.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 font-sans">
              {resenas.map((review) => (
                <div key={review.id} className="bg-white p-4 sm:p-6 rounded-lg border border-stone-200/50 shadow-xs flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-stone-800">{review.autor}</p>
                      </div>
                      <span className="text-[10px] text-stone-400">{formatDate(review.creado_en)}</span>
                    </div>
                    <StarRatingDisplay rating={review.calificacion} size="sm" />
                    <p className="text-xs text-stone-600 leading-relaxed font-light italic">&ldquo;{review.comentario}&rdquo;</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 sm:py-8 font-sans">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-brand-gold/10 flex items-center justify-center mx-auto mb-3">
                <Star className="w-6 h-6 sm:w-7 sm:h-7 text-brand-gold" />
              </div>
              <p className="text-xs sm:text-sm text-stone-500">
                Este producto aún no tiene opiniones.
              </p>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
              {relatedProducts.map((p) => {
                const soap = isSoapProduct(p);
                const displayImage = p.imagenes && p.imagenes.length > 0 ? p.imagenes[0] : p.url_imagen;

                return (
                  <div
                    key={p.id}
                    className="group bg-white rounded-lg border border-stone-200/60 overflow-hidden flex flex-col h-full hover:shadow-md transition-all duration-300"
                  >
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
                      className="relative aspect-square block overflow-hidden bg-stone-100"
                    >
                      <SkeletonImage
                        src={displayImage ?? ''}
                        alt={buildProductImageAlt(p)}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      />
                      <div className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-xs px-2.5 py-0.5 rounded-full shadow-xs border border-stone-100">
                        <span className="text-[9px] font-bold text-stone-600 uppercase tracking-wider">
                          {soap ? 'Jabón' : p.tipo?.toLowerCase() === 'pebetero' ? 'Pebetero' : p.tipo?.toLowerCase() === 'waxmell' ? 'Wax Melt' : p.esBajoPedido ? 'Especial' : 'Vela'}
                        </span>
                      </div>
                    </Link>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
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
                        >
                          <h3 className="font-serif font-medium text-stone-900 text-sm hover:text-brand-gold transition duration-200 line-clamp-1">
                            {formatProductTitle(p.nombre)}
                          </h3>
                        </Link>
                        {p.dimensiones && <p className="text-[10px] text-stone-400 mt-1">Medida: {p.dimensiones}</p>}
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-stone-100 flex justify-between items-center font-sans">
                        {p.esBajoPedido ? (
                          <span className="text-[10px] font-bold text-brand-brown uppercase tracking-wider">Bajo Pedido</span>
                        ) : (
                          <span className="text-xs font-bold text-brand-brown font-serif">
                            ${p.precio?.toLocaleString('es-CO')} COP
                          </span>
                        )}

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
                          className="text-[10px] uppercase font-bold text-brand-gold hover:text-brand-brown transition"
                        >
                          Ver más →
                        </Link>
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

      {/* Fixed Mobile Buy Bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] font-sans">
        {isBajoPedido ? (
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackWhatsAppClick('product_detail_mobile_bar', displayName)}
            className="w-full h-11 rounded-full px-6 font-semibold text-xs tracking-wider uppercase bg-amber-50/90 border border-amber-300/80 text-amber-950 hover:bg-amber-100 transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-98"
          >
            <MessageCircle className="w-4 h-4 text-amber-800 shrink-0" />
            <span>Cotiza por WhatsApp</span>
          </a>
        ) : (
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center h-11 rounded-full border border-stone-300 bg-white shrink-0">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={isOutOfStock || remainingStock <= 0 || quantity <= 1}
                className="min-w-[36px] h-full flex items-center justify-center text-stone-600 hover:text-stone-900 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                aria-label="Disminuir cantidad"
              >
                -
              </button>
              <span className="px-2 text-xs font-medium text-stone-800 min-w-[20px] text-center">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(q + 1, remainingStock))}
                disabled={isOutOfStock || isMaxReached || remainingStock <= 0}
                className="min-w-[36px] h-full flex items-center justify-center text-stone-600 hover:text-stone-900 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                aria-label="Aumentar cantidad"
              >
                +
              </button>
            </div>

            <div className="flex-1 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock || (!isBajoPedido && remainingStock <= 0)}
                className="h-11 rounded-full px-3 text-[11px] font-semibold tracking-wider uppercase bg-white border border-stone-300 text-stone-800 hover:border-[#B8862D] hover:text-[#B8862D] shadow-sm transition-all duration-200 flex items-center justify-center cursor-pointer active:scale-98 disabled:border-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed"
              >
                {isOutOfStock ? 'Agotado' : !isBajoPedido && remainingStock <= 0 ? 'Sin stock' : 'Añadir'}
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock || (!isBajoPedido && remainingStock <= 0)}
                className="h-11 rounded-full px-3 text-[11px] font-semibold tracking-wider uppercase text-white bg-[#B8862D] hover:bg-[#A37424] active:bg-[#91651D] shadow-sm hover:shadow transition-all duration-200 flex items-center justify-center cursor-pointer active:scale-98 disabled:bg-stone-300 disabled:text-stone-500 disabled:cursor-not-allowed"
              >
                {isOutOfStock ? 'Agotado' : 'Comprar'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
