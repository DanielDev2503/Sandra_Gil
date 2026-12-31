'use client';

import React from 'react';
import Link from 'next/link';
import { useCartActions } from '@/context/CartContext';
import { AROMAS, formatAromaLabel } from '@/lib/aromas';
import { isSoapTipo } from '@/lib/catalog-config';
import { getComboMeta } from '@/lib/combos';
import { trackSelectItem } from '@/lib/analytics';
import type { CarouselProduct } from './HomeTypeCarousels';

export function HomeQuickAddButton({
  product,
  displayName,
}: {
  product: CarouselProduct;
  displayName: string;
}) {
  const { addToCart } = useCartActions();
  const isOut = !product.esBajoPedido && typeof product.stock === 'number' && product.stock <= 0;
  const soap = isSoapTipo(product.tipo);
  const isCombo = Boolean(getComboMeta(product.slug));
  const defaultAroma = soap ? null : product.aroma?.trim() || AROMAS[0];

  if (isOut || product.esBajoPedido) {
    return (
      <Link
        href={`/productos/${product.slug}`}
        prefetch={false}
        onClick={() =>
          trackSelectItem('home_bestsellers', {
            id: product.id,
            name: displayName,
            category: product.tipo || undefined,
            price: product.precio ?? 0,
          })
        }
        className="w-full min-h-[42px] rounded-full border border-stone-300 text-[#2C2A29] hover:border-[#2E4A3B] text-sm font-medium inline-flex items-center justify-center transition-colors"
      >
        {isOut ? 'Ver detalles' : 'Personalizar'}
      </Link>
    );
  }

  const handleQuickAdd = () => {
    addToCart(
      {
        id: product.id,
        nombre: displayName,
        precio: product.precio,
        url_imagen: product.url_imagen,
        aroma: defaultAroma,
        stock: product.stock,
        esBajoPedido: false,
      },
      1,
      defaultAroma || undefined
    );
  };

  if (!soap && !isCombo && defaultAroma) {
    return (
      <div className="space-y-2">
        <p className="text-xs text-stone-600 truncate">
          Aroma: <span className="font-medium text-[#2C2A29]">{formatAromaLabel(defaultAroma)}</span>
        </p>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleQuickAdd}
            className="w-full min-h-[42px] rounded-full text-sm font-semibold btn-cta-purchase cursor-pointer"
          >
            Agregar
          </button>
          <Link
            href={`/productos/${product.slug}`}
            prefetch={false}
            onClick={() =>
              trackSelectItem('home_bestsellers', {
                id: product.id,
                name: displayName,
                category: product.tipo || undefined,
                price: product.precio ?? 0,
              })
            }
            className="text-center text-xs font-medium text-[#5C4018] hover:text-[#2E4A3B] underline underline-offset-4 py-1"
          >
            Cambiar aroma
          </Link>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleQuickAdd}
      className="w-full min-h-[42px] rounded-full text-sm font-semibold btn-cta-purchase cursor-pointer"
    >
      Agregar al carrito
    </button>
  );
}
