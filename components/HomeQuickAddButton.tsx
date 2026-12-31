'use client';

import React from 'react';
import Link from 'next/link';
import { useCartActions } from '@/context/CartContext';
import { isSoapTipo } from '@/lib/catalog-config';
import { getComboMeta } from '@/lib/combos';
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

  if (isOut || product.esBajoPedido) {
    return (
      <Link
        href={`/productos/${product.slug}`}
        prefetch={false}
        className="w-full min-h-[42px] rounded-full border border-stone-300 text-[#2C2A29] hover:border-[#2E4A3B] text-sm font-medium inline-flex items-center justify-center transition-colors"
      >
        {isOut ? 'Ver detalles' : 'Personalizar'}
      </Link>
    );
  }

  // Scented single products route to PDP so shoppers deliberately pick among 28 aromas.
  if (!soap && !isCombo) {
    return (
      <Link
        href={`/productos/${product.slug}`}
        prefetch={false}
        className="w-full min-h-[42px] rounded-full text-sm font-semibold btn-cta-purchase inline-flex items-center justify-center"
      >
        Elegir aroma
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() =>
        addToCart(
          {
            id: product.id,
            nombre: displayName,
            precio: product.precio,
            url_imagen: product.url_imagen,
            aroma: soap ? null : product.aroma,
            stock: product.stock,
            esBajoPedido: false,
          },
          1,
          soap ? undefined : product.aroma || undefined
        )
      }
      className="w-full min-h-[42px] rounded-full text-sm font-semibold btn-cta-purchase cursor-pointer"
    >
      Agregar al carrito
    </button>
  );
}
