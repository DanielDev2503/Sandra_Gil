'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useCart } from '@/context/CartContext';
import { X, Plus, Minus, Trash2, ShoppingBag, ShieldCheck, Truck, Lock, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import SkeletonImage from './SkeletonImage';
import { buildProductImageAlt, formatProductTitle } from '@/lib/catalog-config';
import { formatAromaLabel } from '@/lib/aromas';
import { trackCtaIntent, trackViewCart, trackWhatsAppClick } from '@/lib/analytics';

const WA_NUMBER = '573175752029';

interface UpsellProduct {
  id: string;
  nombre: string;
  slug: string;
  precio: number | null;
  url_imagen: string | null;
  tipo: string | null;
  aroma: string | null;
  stock: number;
}

export default function CartDrawer() {
  const { cart, addToCart, updateQuantity, removeFromCart, cartTotal, cartCount, isCartOpen, closeCart } = useCart();
  const [upsellItems, setUpsellItems] = useState<UpsellProduct[]>([]);
  const [upsellLoaded, setUpsellLoaded] = useState(false);
  const hasTrackedOpenRef = useRef(false);

  useEffect(() => {
    if (!isCartOpen) {
      hasTrackedOpenRef.current = false;
      return;
    }
    if (cart.length === 0 || hasTrackedOpenRef.current) return;
    hasTrackedOpenRef.current = true;
    trackViewCart(
      cartTotal,
      cart.map((item) => ({
        id: item.id,
        name: formatProductTitle(item.nombre),
        price: item.precio,
        quantity: item.cantidad,
        aroma: item.aroma || undefined,
      }))
    );
  }, [isCartOpen, cart, cartTotal]);

  useEffect(() => {
    if (!isCartOpen || cart.length === 0 || upsellLoaded) return;
    let cancelled = false;
    fetch('/api/upsell')
      .then((res) => (res.ok ? res.json() : []))
      .then((data: UpsellProduct[]) => {
        if (!cancelled && Array.isArray(data)) {
          setUpsellItems(data);
          setUpsellLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setUpsellLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [isCartOpen, cart.length, upsellLoaded]);

  const suggestedUpsell = upsellItems
    .filter((item) => !cart.some((c) => c.id === item.id) && (item.precio ?? 0) > 0)
    .slice(0, 2);

  // Bloquear scroll de fondo y habilitar cierre con tecla Escape cuando el drawer esté activo
  useEffect(() => {
    if (!isCartOpen) return;

    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCart();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCartOpen, closeCart]);

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] overflow-hidden" role="dialog" aria-modal="true" aria-label="Carrito de compras">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-xs transition-opacity duration-300"
        onClick={closeCart}
      />

      <div className="absolute inset-y-0 right-0 flex max-w-full pl-6 sm:pl-10">
        {/* Panel */}
        <div className="w-full max-w-md transform bg-[#FAF8F5] shadow-2xl transition-all duration-300 ease-in-out flex flex-col h-full border-l border-stone-200">
          {/* Header */}
          <div className="px-6 py-5 border-b border-stone-200/80 bg-white flex items-center justify-between">
            <h2 className="text-xl font-serif font-medium text-stone-900 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-brand-gold" />
              Tu Carrito ({cartCount})
            </h2>
            <button
              onClick={closeCart}
              aria-label="Cerrar carrito"
              className="p-2 rounded-full hover:bg-stone-100 text-stone-500 hover:text-stone-900 transition-all duration-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center text-brand-gold border border-brand-gold/20">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-stone-900 font-medium font-serif text-lg">Tu carrito está vacío</p>
                  <p className="text-xs text-stone-500 mt-1.5 font-sans leading-relaxed max-w-xs mx-auto">
                    Explora nuestro catálogo artesanal y llena tu hogar de aromas y luz natural.
                  </p>
                </div>
                <Link
                  href="/catalogo"
                  onClick={() => closeCart()}
                  className="rounded-full bg-stone-900 text-white px-6 py-2.5 text-xs sm:text-sm font-semibold uppercase tracking-wider hover:bg-stone-800 transition-all inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  Explorar Catálogo &rarr;
                </Link>
              </div>
            ) : (
              cart.map((item, idx) => (
                <div
                  key={`${item.id}-${item.aroma}-${item.variacionId ?? 'base'}-${idx}`}
                  className="flex gap-4 pb-4 border-b border-stone-200/60 last:border-0 last:pb-0 font-sans items-start"
                >
                  <div className="relative w-20 h-20 bg-stone-100 rounded-md border border-stone-200/50 shrink-0 overflow-hidden">
                    <SkeletonImage
                      src={item.url_imagen || '/logo-sandra.webp'}
                      alt={buildProductImageAlt({ nombre: item.nombre })}
                      className="w-full h-full object-cover"
                      fill
                      sizes="80px"
                    />
                  </div>
                  <div className="flex-1 flex flex-col justify-between min-h-[5rem]">
                    <div>
                      <h4 className="font-serif font-medium text-stone-900 text-sm leading-snug">{formatProductTitle(item.nombre)}</h4>
                      {item.variacionNombre && (
                        <p className="text-[10px] text-brand-gold font-semibold uppercase tracking-wider mt-0.5">
                          {item.variacionNombre}
                        </p>
                      )}
                      {item.aroma && item.aroma !== 'Aroma por defecto' && (
                        <p className="text-[10px] text-stone-500 uppercase tracking-wider mt-0.5">
                          Aroma: {formatAromaLabel(item.aroma)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-1">
                      {/* Quantity Selector */}
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center border border-stone-300 rounded-full bg-white shadow-2xs px-1">
                          <button
                            onClick={() => updateQuantity(item.id, item.cantidad - 1, item.aroma || undefined, item.variacionId)}
                            aria-label="Disminuir cantidad"
                            className="px-2.5 py-1 text-stone-500 hover:text-stone-900 hover:bg-stone-50 transition cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-semibold text-stone-800">{item.cantidad}</span>
                          <button
                            onClick={() => updateQuantity(item.id, item.cantidad + 1, item.aroma || undefined, item.variacionId)}
                            disabled={typeof item.stock === 'number' && !item.esBajoPedido && item.cantidad >= item.stock}
                            aria-label="Aumentar cantidad"
                            className="px-2.5 py-1 text-stone-500 hover:text-stone-900 hover:bg-stone-50 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        {typeof item.stock === 'number' && !item.esBajoPedido && item.cantidad >= item.stock && (
                          <span className="text-[10px] text-amber-800 font-medium font-sans">
                            Máx. disponible ({item.stock} uds.)
                          </span>
                        )}
                      </div>

                      {/* Price and delete button */}
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-brand-brown font-serif">
                          ${(item.precio * item.cantidad).toLocaleString('es-CO')} COP
                        </span>
                        <button
                          onClick={() => removeFromCart(item.id, item.aroma || undefined, item.variacionId)}
                          aria-label={`Eliminar ${item.nombre} del carrito`}
                          className="text-stone-400 hover:text-red-600 transition-colors p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}

            {cart.length > 0 && suggestedUpsell.length > 0 && (
              <div className="pt-4 border-t border-stone-200/80 space-y-2.5">
                <p className="text-[11px] uppercase tracking-wider font-bold text-[#855E16]">
                  Completa tu ritual
                </p>
                <div className="space-y-2">
                  {suggestedUpsell.map((u) => {
                    const uName = formatProductTitle(u.nombre);
                    return (
                      <div
                        key={u.id}
                        className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-stone-200/80"
                      >
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-stone-100 shrink-0">
                          <SkeletonImage
                            src={u.url_imagen || '/logo-sandra.webp'}
                            alt={buildProductImageAlt(u)}
                            fill
                            sizes="48px"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-serif text-xs text-stone-900 truncate">{uName}</p>
                          <p className="text-[11px] font-semibold text-[#855E16]">
                            ${(u.precio ?? 0).toLocaleString('es-CO')} COP
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            trackCtaIntent('cart_upsell_add', u.slug);
                            addToCart(
                              {
                                id: u.id,
                                nombre: uName,
                                precio: u.precio,
                                url_imagen: u.url_imagen,
                                aroma: u.aroma,
                                stock: u.stock,
                                esBajoPedido: false,
                              },
                              1,
                              u.aroma || undefined
                            );
                          }}
                          className="shrink-0 px-3 py-1.5 rounded-full bg-[#F4EFE6] hover:bg-[#855E16] hover:text-white border border-[#B88A32]/40 text-[#4A3210] text-[10px] font-bold uppercase tracking-wider transition cursor-pointer"
                        >
                          + Añadir
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer with totals & trust banners */}
          {cart.length > 0 && (
            <div className="border-t border-stone-200 p-6 bg-white space-y-4">
              <div className="flex justify-between items-center text-stone-900">
                <span className="text-sm text-stone-600 font-medium font-sans">Subtotal Productos</span>
                <span className="text-xl font-serif font-semibold text-brand-brown">
                  ${cartTotal.toLocaleString('es-CO')} COP
                </span>
              </div>

              {/* Shipping info */}
              <div className="flex items-center gap-2 text-[11px] text-[#4A3210] font-sans bg-[#F4EFE6] p-2.5 rounded-lg border border-[#B88A32]/30">
                <Truck className="w-4 h-4 text-[#855E16] shrink-0" />
                <span>
                  <strong>Envío GRATIS ($0 COP)</strong> en Bogotá y Sabana · Nacional $9.000 COP.
                </span>
              </div>

              {/* Trust Badges */}
              <div className="grid grid-cols-2 gap-2 text-[10px] text-stone-600 font-sans">
                <div className="flex items-center gap-1.5 bg-amber-50/60 border border-brand-gold/20 p-2 rounded-sm">
                  <Lock className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                  <span className="font-medium">Pago Seguro Wompi</span>
                </div>
                <div className="flex items-center gap-1.5 bg-amber-50/60 border border-brand-gold/20 p-2 rounded-sm">
                  <ShieldCheck className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                  <span className="font-medium">Empaque Protegido</span>
                </div>
              </div>

              <div className="pt-2 space-y-2.5">
                <Link
                  href="/checkout"
                  onClick={() => {
                    trackCtaIntent('cart_proceed_checkout', '/checkout');
                    closeCart();
                  }}
                  className="w-full block text-center py-3.5 bg-brand-brown hover:bg-brand-gold text-white font-semibold text-xs uppercase tracking-widest transition-all duration-300 shadow-md hover:shadow-lg font-sans rounded-full cursor-pointer active:scale-98"
                >
                  Proceder al Checkout
                </Link>
                <a
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Hola Sandra, quiero pedir/pagar por WhatsApp mi carrito:\n${cart
                      .map(
                        (item) =>
                          `- ${item.cantidad}x ${formatProductTitle(item.nombre)}${
                            item.aroma && item.aroma !== 'Aroma por defecto'
                              ? ` (${formatAromaLabel(item.aroma)})`
                              : ''
                          } — $${(item.precio * item.cantidad).toLocaleString('es-CO')} COP`
                      )
                      .join('\n')}\nSubtotal productos: $${cartTotal.toLocaleString('es-CO')} COP`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackWhatsAppClick(
                      'cart_drawer_whatsapp_order',
                      cart.map((i) => formatProductTitle(i.nombre)).slice(0, 3).join(', '),
                      cartTotal
                    )
                  }
                  className="w-full py-2.5 px-4 rounded-full bg-white hover:bg-[#F4EFE6] border border-[#B88A32]/50 text-[#4A3210] font-semibold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#855E16] shrink-0" aria-hidden="true" />
                  <span>Pedir o pagar por WhatsApp</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
