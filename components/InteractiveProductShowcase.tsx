'use client';

import React, { useState, useMemo } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCartActions } from '@/context/CartContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Flame, 
  Droplets, 
  Clock, 
  Check, 
  ShoppingBag,
  Zap
} from 'lucide-react';
import SkeletonImage from './SkeletonImage';
import CandleGlowPulse from './CandleGlowPulse';
import AromaDropdownSelector from './AromaDropdownSelector';
import { getAromaProfile, AROMAS } from '@/lib/aromas';

interface Variacion {
  id: string;
  nombre: string;
  imagen: string;
  precio: number | null;
  activo: boolean;
}

interface Product {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  tipo?: 'VELA' | 'VELA_ENVASE' | 'VELA_ESCULPIDA' | 'JABON' | string;
  aroma?: string | null;
  material?: string | null;
  dimensiones?: string | null;
  precio: number | null;
  esBajoPedido: boolean;
  stock: number;
  url_imagen: string | null;
  imagenes?: string[];
  activo: boolean;
  variaciones?: Variacion[];
}

interface InteractiveProductShowcaseProps {
  product: Product | null;
  availableAromas?: string[];
}

export default function InteractiveProductShowcase({ product, availableAromas = [] }: InteractiveProductShowcaseProps) {
  const router = useRouter();
  const { addToCart, clearCart } = useCartActions();

  // Active variation state
  const activeVariations = useMemo(
    () => (product?.variaciones || []).filter((v) => v.activo),
    [product?.variaciones]
  );
  const [selectedVariation, setSelectedVariation] = useState<Variacion | null>(
    activeVariations.length > 0 ? activeVariations[0] : null
  );

  // Active aroma profile synchronized with official catalog (28 active aromas)
  const productAroma = product?.aroma;
  const aromasList = useMemo(() => {
    if (availableAromas && availableAromas.length > 0) {
      return availableAromas;
    }
    return [...AROMAS];
  }, [availableAromas]);

  const defaultAroma = useMemo(() => {
    if (productAroma && aromasList.includes(productAroma)) {
      return productAroma;
    }
    return aromasList[0] || 'Lavanda & Manzanilla';
  }, [productAroma, aromasList]);

  const [userSelectedAroma, setUserSelectedAroma] = useState<string | null>(null);
  const selectedAroma = userSelectedAroma ?? defaultAroma;
  const setSelectedAroma = (aroma: string) => setUserSelectedAroma(aroma);

  // Active image
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);

  const allImages = useMemo(() => {
    const list: string[] = [];
    if (!product) return list;
    if (selectedVariation?.imagen) {
      list.push(selectedVariation.imagen);
    }
    if (product.imagenes && product.imagenes.length > 0) {
      product.imagenes.forEach((img) => {
        if (!list.includes(img)) list.push(img);
      });
    }
    if (product.url_imagen && !list.includes(product.url_imagen)) {
      list.push(product.url_imagen);
    }
    return list;
  }, [product, selectedVariation]);

  if (!product) return null;

  const currentDisplayImage = allImages[activeImageIndex] || allImages[0] || '';
  const effectivePrice = selectedVariation?.precio ?? product.precio;

  const aromaInfo = getAromaProfile(selectedAroma);
  const currentOlfactory = {
    top: aromaInfo.top,
    heart: aromaInfo.heart,
    base: aromaInfo.base,
    mood: aromaInfo.mood,
  };

  const handleBuyNow = () => {
    if (product.stock <= 0) return;
    clearCart();
    addToCart(
      product,
      1,
      selectedAroma,
      selectedVariation
        ? {
            id: selectedVariation.id,
            nombre: selectedVariation.nombre,
            imagen: selectedVariation.imagen,
            precio: selectedVariation.precio,
          }
        : null
    );
    router.push('/checkout');
  };

  const handleAddToCart = () => {
    if (product.stock <= 0) return;
    addToCart(
      product,
      1,
      selectedAroma,
      selectedVariation
        ? {
            id: selectedVariation.id,
            nombre: selectedVariation.nombre,
            imagen: selectedVariation.imagen,
            precio: selectedVariation.precio,
          }
        : null
    );
  };

  return (
    <section className="bg-white py-16 sm:py-24 border-b border-brand-gold/15 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Title */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-stone-50 rounded-full border border-brand-gold/25 mb-3">
            <CandleGlowPulse size="sm">
              <Sparkles className="w-3 h-3 text-brand-gold" />
            </CandleGlowPulse>
            <span className="text-[10px] uppercase tracking-[0.2em] text-brand-gold font-bold font-sans">
              Experiencia Sensorial
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif font-light text-stone-900 tracking-tight">
            Pieza Destacada & Perfil Olfativo
          </h2>
          <div className="w-12 h-[1px] bg-brand-gold mx-auto mt-3 mb-4" />
          <p className="text-stone-500 text-xs sm:text-sm font-sans font-light">
            Explora las notas aromáticas exclusivas y personaliza tu experiencia antes de ordenar.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          
          {/* Left: Interactive Media Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative aspect-square bg-gradient-to-b from-[#FAF8F5] via-[#F5EFEB] to-[#EAE3DA] rounded-2xl overflow-hidden border border-brand-gold/25 shadow-xl group">
              {/* Ambient candle background glow */}
              {currentDisplayImage && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 overflow-hidden pointer-events-none opacity-20 filter blur-3xl scale-125"
                >
                  <SkeletonImage
                    src={currentDisplayImage}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="200px"
                  />
                </div>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentDisplayImage}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: 'easeInOut' }}
                  className="relative w-full h-full flex items-center justify-center p-4 sm:p-6"
                >
                  <SkeletonImage
                    src={currentDisplayImage}
                    alt={product.tipo === 'JABON' ? `Jabón artesanal botánico ${product.nombre} Sandra Gil - Taller Bogotá` : `Vela artesanal ${product.nombre} en cera de soya natural Sandra Gil - Taller Bogotá`}
                    className="w-full h-full object-contain drop-shadow-md transition-transform duration-500 group-hover:scale-102"
                    fill
                    sizes="(max-width: 1024px) 100vw, (max-width: 1200px) 50vw, 600px"
                  />
                </motion.div>
              </AnimatePresence>

              {/* Floating badges on image */}
              <div className="absolute top-4 left-4 flex flex-col gap-2 z-10">
                <span className="bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold text-brand-brown uppercase tracking-wider shadow-xs border border-brand-gold/30">
                  100% Cera de Soya
                </span>
                {product.stock > 0 && product.stock <= 10 && (
                  <span className="bg-amber-500/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold text-white uppercase tracking-wider shadow-xs">
                    Últimas {product.stock} unidades
                  </span>
                )}
              </div>
            </div>

            {/* Thumbnail list */}
            {allImages.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
                {allImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer bg-white ${
                      activeImageIndex === idx
                        ? 'border-brand-gold ring-2 ring-brand-gold/30 scale-105'
                        : 'border-stone-200 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SkeletonImage
                      src={img}
                      alt={product.tipo === 'JABON' ? `Jabón artesanal botánico ${product.nombre} – miniatura ${idx + 1} Sandra Gil Bogotá` : `Vela artesanal ${product.nombre} en cera de soya natural – miniatura ${idx + 1} Sandra Gil Bogotá`}
                      fill
                      className="object-contain p-1"
                      sizes="80px"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Customization & Olfactory Pyramid */}
          <div className="lg:col-span-6 space-y-6">
            
            {/* Header info */}
            <div>
              <div className="flex items-center gap-2 text-brand-gold mb-1">
                <Sparkles className="w-4 h-4" />
                <span className="text-xs uppercase tracking-widest font-semibold font-sans">
                  Edición Artesanal Limitada
                </span>
              </div>
              <Link href={`/productos/${product.slug}`} className="group/title block">
                <h3 className="text-2xl sm:text-3xl md:text-4xl font-serif font-normal text-stone-900 group-hover/title:text-brand-brown transition-colors leading-tight">
                  {product.nombre}
                </h3>
              </Link>
              
              <div className="flex items-baseline gap-3 mt-3">
                <span className="text-2xl sm:text-3xl font-serif font-semibold text-brand-brown">
                  {effectivePrice ? `$${effectivePrice.toLocaleString('es-CO')} COP` : 'Bajo Pedido'}
                </span>
                <span className="text-xs text-amber-800 font-medium bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                  ✓ Envío Gratis en Bogotá
                </span>
              </div>
            </div>

            {/* Variations Switcher (if any) */}
            {activeVariations.length > 0 && (
              <div className="space-y-2.5">
                <label className="text-xs uppercase tracking-wider font-semibold text-stone-700 block">
                  Elige tu Presentación:
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {activeVariations.map((v) => {
                    const isSelected = selectedVariation?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        onClick={() => {
                          setSelectedVariation(v);
                          setActiveImageIndex(0);
                        }}
                        className={`px-4 py-2.5 min-h-[44px] rounded-full text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer border ${
                          isSelected
                            ? 'bg-brand-brown text-white border-brand-brown shadow-sm'
                            : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 text-brand-gold" />}
                        <span>{v.nombre}</span>
                        {v.precio && (
                          <span className="text-[10px] opacity-80">
                            (${v.precio.toLocaleString('es-CO')})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Scent Selector */}
            <AromaDropdownSelector
              aromas={aromasList}
              selectedAroma={selectedAroma}
              onSelectAroma={setSelectedAroma}
              productName={product.nombre}
              showNotice={true}
              showOlfactoryCard={false}
            />

            {/* Olfactory Pyramid Card */}
            <div className="bg-[#FAF8F5] p-4 sm:p-5 rounded-xl border border-brand-gold/25 space-y-3 font-sans">
              <div className="flex items-center justify-between pb-2 border-b border-brand-gold/15">
                <div className="flex items-center gap-2 text-brand-brown">
                  <Droplets className="w-4 h-4 text-brand-gold" />
                  <span className="text-xs uppercase tracking-wider font-bold capitalize">
                    Pirámide Olfativa · {selectedAroma}
                  </span>
                </div>
                {aromaInfo.tag && (
                  <span className="text-[10px] font-semibold text-brand-brown bg-brand-gold/15 px-2.5 py-0.5 rounded-full border border-brand-gold/30">
                    {aromaInfo.tag}
                  </span>
                )}
              </div>

              {aromaInfo.description && (
                <p className="text-xs text-stone-600 font-light leading-relaxed">
                  {aromaInfo.description}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-white/80 p-2.5 rounded-lg border border-brand-gold/15">
                  <p className="text-[10px] uppercase font-bold text-stone-400">Salida</p>
                  <p className="font-medium text-stone-800 mt-0.5">{currentOlfactory.top}</p>
                </div>
                <div className="bg-white/80 p-2.5 rounded-lg border border-brand-gold/15">
                  <p className="text-[10px] uppercase font-bold text-stone-400">Corazón</p>
                  <p className="font-medium text-stone-800 mt-0.5">{currentOlfactory.heart}</p>
                </div>
                <div className="bg-white/80 p-2.5 rounded-lg border border-brand-gold/15">
                  <p className="text-[10px] uppercase font-bold text-stone-400">Fondo</p>
                  <p className="font-medium text-stone-800 mt-0.5">{currentOlfactory.base}</p>
                </div>
              </div>

              {/* Craftsmanship attributes (Prevención de punto huérfano) */}
              <div className="flex flex-wrap items-center gap-3 pt-2 text-[11px] text-stone-500 font-sans">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                  <span>{product.dimensiones || '~45 horas de combustión limpia'}</span>
                </span>
                <span className="text-stone-300">•</span>
                <span className="flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                  <span>{product.material || '100% Cera de Soya Natural'}</span>
                </span>
                <span className="text-stone-300">•</span>
                <span className="text-stone-600 font-medium">Envase de cristal reutilizable</span>
              </div>
            </div>

            {/* Action Buttons con Claridad Comercial */}
            <div className="space-y-3 pt-2">
              <button
                onClick={handleBuyNow}
                disabled={product.stock <= 0}
                className="w-full py-4 min-h-[48px] bg-brand-gold hover:bg-brand-brown text-white text-xs uppercase tracking-widest font-bold rounded-full transition-all duration-300 shadow-md hover:shadow-xl flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:bg-stone-300 disabled:cursor-not-allowed"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>Comprar Ahora · Pago Seguro</span>
              </button>

              <button
                onClick={handleAddToCart}
                disabled={product.stock <= 0}
                className="w-full py-3.5 min-h-[48px] bg-white hover:bg-stone-50 border border-brand-brown text-brand-brown text-xs uppercase tracking-widest font-semibold rounded-full transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:border-stone-300 disabled:text-stone-400 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Añadir al Carrito</span>
              </button>
            </div>

            {/* Sellos de Confianza Financiera & Logística */}
            <div className="pt-2 space-y-2.5">
              <p className="text-[11px] text-stone-500 text-center font-sans tracking-wide">
                Despachos locales desde Bogotá · Pago protegido por <strong>Wompi (Bancolombia)</strong>
              </p>
              
              {/* Chips de Métodos de Pago Aceptados */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 font-sans">
                <span className="px-2.5 py-0.5 bg-stone-100 border border-stone-200 text-stone-700 text-[10px] font-semibold rounded-full">
                  Wompi
                </span>
                <span className="px-2.5 py-0.5 bg-stone-100 border border-stone-200 text-stone-700 text-[10px] font-semibold rounded-full">
                  Bancolombia
                </span>
                <span className="px-2.5 py-0.5 bg-stone-100 border border-stone-200 text-stone-700 text-[10px] font-semibold rounded-full">
                  Nequi
                </span>
                <span className="px-2.5 py-0.5 bg-stone-100 border border-stone-200 text-stone-700 text-[10px] font-semibold rounded-full">
                  PSE
                </span>
                <span className="px-2.5 py-0.5 bg-stone-100 border border-stone-200 text-stone-700 text-[10px] font-semibold rounded-full">
                  Tarjetas Débito / Crédito
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
