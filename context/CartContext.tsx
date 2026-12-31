'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { CheckCircle2 } from 'lucide-react';
import { trackAddToCart, trackRemoveFromCart } from '@/lib/analytics';

export interface CartItem {
  id: string;
  nombre: string;
  precio: number;
  cantidad: number;
  url_imagen: string;
  aroma?: string | null;
  variacionId?: string | null;
  variacionNombre?: string | null;
  stock?: number | null;
  esBajoPedido?: boolean | null;
}

export interface AddToCartProduct {
  id: string;
  nombre: string;
  precio: number | null;
  url_imagen: string | null;
  aroma?: string | null;
  stock?: number | null;
  esBajoPedido?: boolean | null;
}

export interface AddToCartVariation {
  id: string;
  nombre: string;
  imagen: string;
  precio: number | null;
}

export interface CartActionsContextType {
  addToCart: (
    product: AddToCartProduct,
    cantidad?: number,
    selectedAroma?: string,
    variacion?: AddToCartVariation | null
  ) => void;
  removeFromCart: (productId: string, aroma?: string | null, variacionId?: string | null) => void;
  updateQuantity: (productId: string, cantidad: number, aroma?: string | null, variacionId?: string | null) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
}

export interface CartStateContextType {
  cart: CartItem[];
  cartCount: number;
  cartTotal: number;
}

export interface CartUiContextType {
  isCartOpen: boolean;
  toastMessage: string | null;
}

export interface CartContextType
  extends CartActionsContextType,
    CartStateContextType,
    CartUiContextType {}

const CartActionsContext = createContext<CartActionsContextType | undefined>(undefined);
const CartStateContext = createContext<CartStateContextType | undefined>(undefined);
const CartUiContext = createContext<CartUiContextType | undefined>(undefined);

/** Identity match: same product + same aroma + same variation */
function cartItemMatches(
  item: CartItem,
  productId: string,
  aroma?: string | null,
  variacionId?: string | null
): boolean {
  return (
    item.id === productId &&
    (item.aroma ?? null) === (aroma ?? null) &&
    (item.variacionId ?? null) === (variacionId ?? null)
  );
}

const CartToast = React.memo(function CartToast() {
  const { toastMessage } = useCartUi();

  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[90] bg-[#2E4A3B] text-white px-5 py-3 rounded-xl shadow-xl border border-[#233A2E] flex items-center gap-2.5 animate-[toastIn_0.2s_ease-out] font-sans text-sm max-w-[calc(100%-2rem)]"
    >
      <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
      <span className="font-medium text-white">{toastMessage}</span>
    </div>
  );
});

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const cartRef = useRef<CartItem[]>([]);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep ref synchronized with committed cart state
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  // Clear pending toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current !== null) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  // Load cart from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('sandra_gil_velas_cart');
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) {
          cartRef.current = parsed;
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setCart(parsed);
        }
      } catch (e) {
        console.error('Error loading cart from localStorage', e);
      }
    }
    setIsLoaded(true);
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('sandra_gil_velas_cart', JSON.stringify(cart));
    }
  }, [cart, isLoaded]);

  const openCart = useCallback(() => {
    setIsCartOpen(true);
  }, []);

  const closeCart = useCallback(() => {
    setIsCartOpen(false);
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimeoutRef.current !== null) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToastMessage(message);
    toastTimeoutRef.current = setTimeout(() => {
      toastTimeoutRef.current = null;
      setToastMessage(null);
    }, 3500);
  }, []);

  const addToCart = useCallback(
    (
      product: AddToCartProduct,
      cantidad = 1,
      selectedAroma?: string,
      variacion?: AddToCartVariation | null
    ) => {
      // Determine the effective price: variation price > product price
      const effectivePrice = variacion?.precio ?? product.precio;
      if (effectivePrice === null) return;

      const finalAroma = selectedAroma || product.aroma || 'Aroma por defecto';
      const finalImage = variacion?.imagen || product.url_imagen || '';
      const finalVariacionId = variacion?.id ?? null;
      const finalVariacionNombre = variacion?.nombre ?? null;
      const isBajoPedido = Boolean(product.esBajoPedido);
      const hasNumericStock = typeof product.stock === 'number';
      const maxAvailable = hasNumericStock ? Math.max(0, product.stock!) : Infinity;

      // Si el producto está agotado de antemano y no es bajo pedido
      if (!isBajoPedido && hasNumericStock && maxAvailable <= 0) {
        showToast(`"${product.nombre}" está agotado`);
        return;
      }

      const prevCart = cartRef.current;
      let toastFeedback = `"${product.nombre}" añadido al carrito`;
      let nextCart: CartItem[] = prevCart;

      // 1. Calcular cuántas unidades de este mismo producto ya existen en el carrito
      const existingProductQty = prevCart
        .filter((item) => item.id === product.id)
        .reduce((sum, item) => sum + item.cantidad, 0);

      // 2. Si no es bajo pedido, validar límite contra stock real
      if (!isBajoPedido && hasNumericStock && existingProductQty >= maxAvailable) {
        toastFeedback = `Has alcanzado el límite de stock disponible (${maxAvailable} uds.)`;
      } else {
        // 3. Cantidad efectiva que se puede añadir sin sobrepasar el stock
        const allowedToAdd =
          !isBajoPedido && hasNumericStock
            ? Math.min(cantidad, maxAvailable - existingProductQty)
            : cantidad;

        if (allowedToAdd <= 0) {
          toastFeedback = `Has alcanzado el límite de stock disponible (${maxAvailable} uds.)`;
        } else {
          if (!isBajoPedido && hasNumericStock && existingProductQty + allowedToAdd >= maxAvailable) {
            toastFeedback = `Añadido al carrito (límite de ${maxAvailable} uds. alcanzado)`;
          } else {
            toastFeedback = `"${product.nombre}" añadido al carrito`;
          }

          const existingIndex = prevCart.findIndex((item) =>
            cartItemMatches(item, product.id, finalAroma, finalVariacionId)
          );

          if (existingIndex > -1) {
            const updated = [...prevCart];
            updated[existingIndex] = {
              ...updated[existingIndex],
              cantidad: updated[existingIndex].cantidad + allowedToAdd,
              stock: product.stock,
              esBajoPedido: product.esBajoPedido,
            };
            nextCart = updated;
          } else {
            nextCart = [
              ...prevCart,
              {
                id: product.id,
                nombre: product.nombre,
                precio: effectivePrice,
                cantidad: allowedToAdd,
                url_imagen: finalImage,
                aroma: finalAroma,
                variacionId: finalVariacionId,
                variacionNombre: finalVariacionNombre,
                stock: product.stock,
                esBajoPedido: product.esBajoPedido,
              },
            ];
          }
        }
      }

      if (nextCart !== prevCart) {
        cartRef.current = nextCart;
        setCart(nextCart);
      }

      trackAddToCart({
        id: product.id,
        name: product.nombre,
        price: effectivePrice,
        quantity: cantidad,
        aroma: finalAroma,
      });
      showToast(toastFeedback);
      openCart();
    },
    [openCart, showToast]
  );

  const removeFromCart = useCallback(
    (productId: string, aroma?: string | null, variacionId?: string | null) => {
      const prevCart = cartRef.current;
      const matched = prevCart.filter((item) =>
        cartItemMatches(item, productId, aroma, variacionId)
      );
      matched.forEach((item) =>
        trackRemoveFromCart({
          id: item.id,
          name: item.nombre,
          price: item.precio,
          quantity: item.cantidad,
          aroma: item.aroma || undefined,
        })
      );
      const nextCart = prevCart.filter(
        (item) => !cartItemMatches(item, productId, aroma, variacionId)
      );
      cartRef.current = nextCart;
      setCart(nextCart);
      if (matched.length > 0) {
        showToast(`"${matched[0].nombre}" eliminado del carrito`);
      }
    },
    [showToast]
  );

  const updateQuantity = useCallback(
    (productId: string, cantidad: number, aroma?: string | null, variacionId?: string | null) => {
      if (cantidad <= 0) {
        removeFromCart(productId, aroma, variacionId);
        return;
      }

      const prevCart = cartRef.current;
      const targetItem = prevCart.find((item) =>
        cartItemMatches(item, productId, aroma, variacionId)
      );
      if (!targetItem) return;

      let finalQty = cantidad;
      if (typeof targetItem.stock === 'number' && !targetItem.esBajoPedido) {
        const otherLinesQty = prevCart
          .filter(
            (item) =>
              item.id === productId &&
              !cartItemMatches(item, productId, aroma, variacionId)
          )
          .reduce((sum, item) => sum + item.cantidad, 0);

        const maxAvailableForThisItem = Math.max(0, targetItem.stock - otherLinesQty);
        finalQty = Math.min(cantidad, maxAvailableForThisItem);

        if (cantidad > maxAvailableForThisItem) {
          showToast(`Límite de stock disponible (${targetItem.stock} uds.) alcanzado`);
        }
      }

      const nextCart = prevCart.map((item) =>
        cartItemMatches(item, productId, aroma, variacionId)
          ? { ...item, cantidad: finalQty }
          : item
      );
      cartRef.current = nextCart;
      setCart(nextCart);
    },
    [removeFromCart, showToast]
  );

  const clearCart = useCallback(() => {
    cartRef.current = [];
    setCart([]);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((total, item) => total + item.cantidad, 0),
    [cart]
  );
  const cartTotal = useMemo(
    () => cart.reduce((total, item) => total + item.precio * item.cantidad, 0),
    [cart]
  );

  const actionsValue = useMemo<CartActionsContextType>(
    () => ({
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      openCart,
      closeCart,
    }),
    [addToCart, removeFromCart, updateQuantity, clearCart, openCart, closeCart]
  );

  const stateValue = useMemo<CartStateContextType>(
    () => ({
      cart,
      cartCount,
      cartTotal,
    }),
    [cart, cartCount, cartTotal]
  );

  const uiValue = useMemo<CartUiContextType>(
    () => ({
      isCartOpen,
      toastMessage,
    }),
    [isCartOpen, toastMessage]
  );

  return (
    <CartActionsContext.Provider value={actionsValue}>
      <CartStateContext.Provider value={stateValue}>
        <CartUiContext.Provider value={uiValue}>
          {children}
          <CartToast />
        </CartUiContext.Provider>
      </CartStateContext.Provider>
    </CartActionsContext.Provider>
  );
}

export function useCartActions(): CartActionsContextType {
  const context = useContext(CartActionsContext);
  if (!context) {
    throw new Error('useCartActions must be used within a CartProvider');
  }
  return context;
}

export function useCartState(): CartStateContextType {
  const context = useContext(CartStateContext);
  if (!context) {
    throw new Error('useCartState must be used within a CartProvider');
  }
  return context;
}

export function useCartUi(): CartUiContextType {
  const context = useContext(CartUiContext);
  if (!context) {
    throw new Error('useCartUi must be used within a CartProvider');
  }
  return context;
}

export function useCart(): CartContextType {
  const state = useCartState();
  const actions = useCartActions();
  const ui = useCartUi();

  return useMemo(
    () => ({
      ...state,
      ...actions,
      ...ui,
    }),
    [state, actions, ui]
  );
}
