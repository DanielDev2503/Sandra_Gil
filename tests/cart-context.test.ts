import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import {
  CartProvider,
  useCart,
  useCartActions,
  useCartState,
  useCartUi,
  type CartActionsContextType,
  type CartStateContextType,
  type CartUiContextType,
} from '@/context/CartContext';

/**
 * Minimal DOM implementation sufficient to mount React 19 `createRoot`
 * without adding external DOM/testing dependencies.
 */
class FakeNode {
  nodeType: number;
  nodeName: string;
  parentNode: FakeNode | null = null;
  childNodes: FakeNode[] = [];
  ownerDocument: FakeDocument;
  nodeValue: string | null = null;

  constructor(nodeType: number, nodeName: string, ownerDocument: FakeDocument) {
    this.nodeType = nodeType;
    this.nodeName = nodeName;
    this.ownerDocument = ownerDocument;
  }

  get firstChild(): FakeNode | null {
    return this.childNodes[0] ?? null;
  }

  get lastChild(): FakeNode | null {
    return this.childNodes[this.childNodes.length - 1] ?? null;
  }

  get nextSibling(): FakeNode | null {
    if (!this.parentNode) return null;
    const idx = this.parentNode.childNodes.indexOf(this);
    return idx >= 0 ? (this.parentNode.childNodes[idx + 1] ?? null) : null;
  }

  get textContent(): string {
    if (this.nodeType === 3) return this.nodeValue ?? '';
    return this.childNodes.map((child) => child.textContent).join('');
  }

  set textContent(value: string) {
    if (this.nodeType === 3) {
      this.nodeValue = value;
      return;
    }
    this.childNodes.forEach((child) => {
      child.parentNode = null;
    });
    this.childNodes = [];
    if (value) {
      this.appendChild(this.ownerDocument.createTextNode(value));
    }
  }

  appendChild(child: FakeNode): FakeNode {
    if (child.parentNode) {
      child.parentNode.removeChild(child);
    }
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }

  insertBefore(child: FakeNode, before: FakeNode | null): FakeNode {
    if (!before) return this.appendChild(child);
    if (child.parentNode) {
      child.parentNode.removeChild(child);
    }
    const idx = this.childNodes.indexOf(before);
    child.parentNode = this;
    if (idx === -1) {
      this.childNodes.push(child);
    } else {
      this.childNodes.splice(idx, 0, child);
    }
    return child;
  }

  removeChild(child: FakeNode): FakeNode {
    const idx = this.childNodes.indexOf(child);
    if (idx !== -1) {
      this.childNodes.splice(idx, 1);
      child.parentNode = null;
    }
    return child;
  }

  addEventListener() {}
  removeEventListener() {}
  dispatchEvent() {
    return true;
  }
}

class FakeElement extends FakeNode {
  tagName: string;
  namespaceURI: string;
  attributes = new Map<string, string>();
  style: Record<string, string> = {};

  constructor(tagName: string, ownerDocument: FakeDocument, namespaceURI = 'http://www.w3.org/1999/xhtml') {
    super(1, tagName.toUpperCase(), ownerDocument);
    this.tagName = tagName.toUpperCase();
    this.namespaceURI = namespaceURI;
  }

  setAttribute(name: string, value: string) {
    this.attributes.set(name, String(value));
  }

  setAttributeNS(_ns: string | null, name: string, value: string) {
    this.attributes.set(name, String(value));
  }

  removeAttribute(name: string) {
    this.attributes.delete(name);
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }
}

class FakeDocument extends FakeNode {
  defaultView: unknown = null;
  documentElement: FakeElement;
  body: FakeElement;
  head: FakeElement;
  activeElement: FakeElement | null = null;

  constructor() {
    super(9, '#document', null as unknown as FakeDocument);
    this.ownerDocument = this;
    this.documentElement = new FakeElement('html', this);
    this.head = new FakeElement('head', this);
    this.body = new FakeElement('body', this);
    this.documentElement.appendChild(this.head);
    this.documentElement.appendChild(this.body);
  }

  createElement(tagName: string): FakeElement {
    return new FakeElement(tagName, this);
  }

  createElementNS(ns: string, tagName: string): FakeElement {
    return new FakeElement(tagName, this, ns);
  }

  createTextNode(text: string): FakeNode {
    const node = new FakeNode(3, '#text', this);
    node.nodeValue = String(text);
    return node;
  }

  createComment(text: string): FakeNode {
    const node = new FakeNode(8, '#comment', this);
    node.nodeValue = String(text);
    return node;
  }
}

function installTestDom() {
  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevDocument = (globalThis as Record<string, unknown>).document;
  const prevLocalStorage = (globalThis as Record<string, unknown>).localStorage;
  const prevActEnv = (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT;
  const prevHTMLElement = (globalThis as Record<string, unknown>).HTMLElement;
  const prevHTMLIFrameElement = (globalThis as Record<string, unknown>).HTMLIFrameElement;

  class FakeIFrameElement extends FakeElement {}

  const doc = new FakeDocument();
  const storage = new Map<string, string>();
  const localStorageMock = {
    getItem: (key: string) => (storage.has(key) ? storage.get(key)! : null),
    setItem: (key: string, value: string) => {
      storage.set(key, String(value));
    },
    removeItem: (key: string) => {
      storage.delete(key);
    },
    clear: () => {
      storage.clear();
    },
  };

  const win = {
    document: doc,
    localStorage: localStorageMock,
    addEventListener: () => {},
    removeEventListener: () => {},
    HTMLElement: FakeElement,
    HTMLIFrameElement: FakeIFrameElement,
    Node: FakeNode,
    Element: FakeElement,
    navigator: { userAgent: 'node-test' },
  };
  doc.defaultView = win;

  (globalThis as Record<string, unknown>).window = win;
  (globalThis as Record<string, unknown>).document = doc;
  (globalThis as Record<string, unknown>).localStorage = localStorageMock;
  (globalThis as Record<string, unknown>).HTMLElement = FakeElement;
  (globalThis as Record<string, unknown>).HTMLIFrameElement = FakeIFrameElement;
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

  const container = doc.createElement('div');
  doc.body.appendChild(container);

  return {
    container,
    localStorage: localStorageMock,
    cleanup() {
      (globalThis as Record<string, unknown>).window = prevWindow;
      (globalThis as Record<string, unknown>).document = prevDocument;
      (globalThis as Record<string, unknown>).localStorage = prevLocalStorage;
      (globalThis as Record<string, unknown>).HTMLElement = prevHTMLElement;
      (globalThis as Record<string, unknown>).HTMLIFrameElement = prevHTMLIFrameElement;
      (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = prevActEnv;
    },
  };
}

describe('CartContext split providers regression suite', () => {
  it('does not re-render memoized useCartActions consumers on addToCart, drawer toggle, or 3500ms toast dismissal', async () => {
    const dom = installTestDom();
    mock.timers.enable({ apis: ['setTimeout'] });

    let actionsRenderCount = 0;
    let stateRenderCount = 0;
    let uiRenderCount = 0;
    let latestActions!: CartActionsContextType;
    let latestState!: CartStateContextType;
    let latestUi!: CartUiContextType;
    let latestCompositeCount = 0;

    const MemoActionsConsumer = React.memo(function MemoActionsConsumer() {
      actionsRenderCount += 1;
      latestActions = useCartActions();
      return React.createElement('div', null, 'actions');
    });

    const MemoStateConsumer = React.memo(function MemoStateConsumer() {
      stateRenderCount += 1;
      latestState = useCartState();
      return React.createElement('div', null, String(latestState.cartCount));
    });

    const MemoUiConsumer = React.memo(function MemoUiConsumer() {
      uiRenderCount += 1;
      latestUi = useCartUi();
      return React.createElement('div', null, latestUi.isCartOpen ? 'open' : 'closed');
    });

    const CompositeConsumer = React.memo(function CompositeConsumer() {
      const composite = useCart();
      latestCompositeCount = composite.cartCount;
      return React.createElement('div', null, String(composite.cartCount));
    });

    const root = createRoot(dom.container as unknown as Element);

    try {
      await act(async () => {
        root.render(
          React.createElement(
            CartProvider,
            null,
            React.createElement(MemoActionsConsumer),
            React.createElement(MemoStateConsumer),
            React.createElement(MemoUiConsumer),
            React.createElement(CompositeConsumer)
          )
        );
      });

      const initialActions = { ...latestActions };
      const actionsRendersAfterMount = actionsRenderCount;
      const stateRendersAfterMount = stateRenderCount;
      const uiRendersAfterMount = uiRenderCount;

      assert.equal(actionsRendersAfterMount, 1, 'MemoActionsConsumer should render once on mount');
      assert.equal(stateRendersAfterMount, 1, 'MemoStateConsumer should render once on mount');
      assert.equal(uiRendersAfterMount, 1, 'MemoUiConsumer should render once on mount');

      const sampleProduct = {
        id: 'vela-lavanda-1',
        nombre: 'Vela Lavanda',
        precio: 45000,
        url_imagen: '/vela.webp',
        aroma: 'Lavanda',
        stock: 2,
        esBajoPedido: false,
      };

      // 1. Add to cart: actions consumer must NOT re-render; state and UI consumers update
      await act(async () => {
        latestActions.addToCart(sampleProduct, 1, 'Lavanda');
      });

      assert.equal(
        actionsRenderCount,
        actionsRendersAfterMount,
        'addToCart must not re-render memoized useCartActions consumer'
      );
      assert.strictEqual(latestActions.addToCart, initialActions.addToCart);
      assert.strictEqual(latestActions.removeFromCart, initialActions.removeFromCart);
      assert.strictEqual(latestActions.updateQuantity, initialActions.updateQuantity);
      assert.strictEqual(latestActions.clearCart, initialActions.clearCart);
      assert.strictEqual(latestActions.openCart, initialActions.openCart);
      assert.strictEqual(latestActions.closeCart, initialActions.closeCart);

      assert.equal(latestState.cartCount, 1);
      assert.equal(latestState.cartTotal, 45000);
      assert.equal(latestCompositeCount, 1);
      assert.equal(latestUi.isCartOpen, true);
      assert.equal(latestUi.toastMessage, '"Vela Lavanda" añadido al carrito');

      const stateRendersAfterAdd = stateRenderCount;

      // 2. Drawer close & open: neither actions nor state consumers may re-render
      await act(async () => {
        latestActions.closeCart();
      });
      assert.equal(latestUi.isCartOpen, false);
      assert.equal(actionsRenderCount, actionsRendersAfterMount, 'closeCart must not re-render actions consumer');
      assert.equal(stateRenderCount, stateRendersAfterAdd, 'closeCart must not re-render state consumer');

      await act(async () => {
        latestActions.openCart();
      });
      assert.equal(latestUi.isCartOpen, true);
      assert.equal(actionsRenderCount, actionsRendersAfterMount, 'openCart must not re-render actions consumer');
      assert.equal(stateRenderCount, stateRendersAfterAdd, 'openCart must not re-render state consumer');

      // 3. Toast auto-dismiss after 3500ms: neither actions nor state consumers may re-render
      await act(async () => {
        mock.timers.tick(3500);
      });
      assert.equal(latestUi.toastMessage, null);
      assert.equal(actionsRenderCount, actionsRendersAfterMount, 'toast dismissal must not re-render actions consumer');
      assert.equal(stateRenderCount, stateRendersAfterAdd, 'toast dismissal must not re-render state consumer');

      // 4. Stock limit validation on addToCart & updateQuantity
      await act(async () => {
        latestActions.addToCart(sampleProduct, 1, 'Lavanda');
      });
      assert.equal(latestState.cartCount, 2);
      assert.equal(latestUi.toastMessage, 'Añadido al carrito (límite de 2 uds. alcanzado)');

      await act(async () => {
        latestActions.addToCart(sampleProduct, 1, 'Lavanda');
      });
      assert.equal(latestState.cartCount, 2);
      assert.equal(latestUi.toastMessage, 'Has alcanzado el límite de stock disponible (2 uds.)');

      await act(async () => {
        latestActions.updateQuantity('vela-lavanda-1', 5, 'Lavanda', null);
      });
      assert.equal(latestState.cartCount, 2);
      assert.equal(latestUi.toastMessage, 'Límite de stock disponible (2 uds.) alcanzado');

      // 5. Synchronous clearCart() + addToCart() (Buy Now flow) must not suffer stale cart ref
      const secondProduct = {
        id: 'vela-vainilla-2',
        nombre: 'Vela Vainilla',
        precio: 38000,
        url_imagen: '/vainilla.webp',
        aroma: 'Vainilla',
        stock: 5,
        esBajoPedido: false,
      };
      await act(async () => {
        latestActions.clearCart();
        latestActions.addToCart(secondProduct, 1, 'Vainilla');
      });
      assert.equal(latestState.cart.length, 1);
      assert.equal(latestState.cart[0].id, 'vela-vainilla-2');
      assert.equal(latestState.cartCount, 1);
      assert.equal(latestState.cartTotal, 38000);

      // 6. localStorage persistence under sandra_gil_velas_cart
      const persisted = JSON.parse(dom.localStorage.getItem('sandra_gil_velas_cart') ?? '[]');
      assert.equal(persisted.length, 1);
      assert.equal(persisted[0].id, 'vela-vainilla-2');

      // 7. After all operations, memoized useCartActions consumer still rendered only once
      assert.equal(
        actionsRenderCount,
        actionsRendersAfterMount,
        'MemoActionsConsumer must never re-render after initial mount'
      );
    } finally {
      await act(async () => {
        root.unmount();
      });
      mock.timers.reset();
      dom.cleanup();
    }
  });

  it('keeps 50 mounted memoized card consumers and Header nav at 0 wasted renders and avoids CartDrawer keydown re-registration', async () => {
    const dom = installTestDom();
    mock.timers.enable({ apis: ['setTimeout'] });

    const CARD_COUNT = 50;
    let totalCardRenders = 0;
    let headerNavRenders = 0;
    let headerCartBadgeRenders = 0;
    let keydownRegistrations = 0;
    let capturedActions!: CartActionsContextType;

    const MockCard = React.memo(function MockCard({ id }: { id: string }) {
      totalCardRenders += 1;
      const actions = useCartActions();
      if (id === 'card-0') {
        capturedActions = actions;
      }
      return React.createElement('div', null, id);
    });

    const MockHeaderCartButton = React.memo(function MockHeaderCartButton() {
      headerCartBadgeRenders += 1;
      const { cartCount } = useCartState();
      useCartActions();
      return React.createElement('button', null, String(cartCount));
    });

    const MockHeader = React.memo(function MockHeader() {
      headerNavRenders += 1;
      return React.createElement(
        'header',
        null,
        React.createElement('nav', null, 'Navigation'),
        React.createElement(MockHeaderCartButton)
      );
    });

    function MockDrawerKeydownListener() {
      const { isCartOpen, closeCart } = useCart();
      React.useEffect(() => {
        if (!isCartOpen) return;
        keydownRegistrations += 1;
      }, [isCartOpen, closeCart]);
      return null;
    }

    const cards = Array.from({ length: CARD_COUNT }, (_, idx) =>
      React.createElement(MockCard, { key: `card-${idx}`, id: `card-${idx}` })
    );

    const root = createRoot(dom.container as unknown as Element);

    try {
      await act(async () => {
        root.render(
          React.createElement(
            CartProvider,
            null,
            React.createElement(MockHeader),
            ...cards,
            React.createElement(MockDrawerKeydownListener)
          )
        );
      });

      assert.equal(totalCardRenders, CARD_COUNT);
      assert.equal(headerNavRenders, 1);
      assert.equal(headerCartBadgeRenders, 1);
      assert.equal(keydownRegistrations, 0);

      // Add to cart opens drawer and updates cartCount
      await act(async () => {
        capturedActions.addToCart(
          {
            id: 'prod-1',
            nombre: 'Vela Rosa',
            precio: 50000,
            url_imagen: '/rosa.webp',
            aroma: 'Rosas',
            stock: 10,
            esBajoPedido: false,
          },
          1,
          'Rosas'
        );
      });

      assert.equal(totalCardRenders, CARD_COUNT, '0 of 50 mounted cards should re-render on addToCart');
      assert.equal(headerNavRenders, 1, 'Header navigation must not re-render on addToCart');
      assert.equal(headerCartBadgeRenders, 2, 'Only HeaderCartButton should re-render when cartCount changes');
      assert.equal(keydownRegistrations, 1, 'CartDrawer keydown listener registers once when opened');

      // Update quantity while drawer is open: closeCart stays stable so keydown does not re-register
      await act(async () => {
        capturedActions.updateQuantity('prod-1', 3, 'Rosas', null);
      });
      assert.equal(keydownRegistrations, 1, 'CartDrawer keydown listener must not re-register on cart updates');
      assert.equal(totalCardRenders, CARD_COUNT, '0 cards should re-render on updateQuantity');
      assert.equal(headerNavRenders, 1, 'Header nav must not re-render on updateQuantity');

      // Toast dismissal after 3500ms: 0 card renders, 0 header renders, 0 badge renders, 0 keydown re-registrations
      const badgeRendersBeforeDismiss = headerCartBadgeRenders;
      await act(async () => {
        mock.timers.tick(3500);
      });
      assert.equal(totalCardRenders, CARD_COUNT, '0 cards should re-render on toast dismissal');
      assert.equal(headerNavRenders, 1, 'Header nav must not re-render on toast dismissal');
      assert.equal(
        headerCartBadgeRenders,
        badgeRendersBeforeDismiss,
        'HeaderCartButton must not re-render on toast dismissal'
      );
      assert.equal(keydownRegistrations, 1, 'CartDrawer keydown listener must not re-register on toast dismissal');

      // Close drawer
      await act(async () => {
        capturedActions.closeCart();
      });
      assert.equal(totalCardRenders, CARD_COUNT, '0 cards should re-render on closeCart');
      assert.equal(headerNavRenders, 1, 'Header nav must not re-render on closeCart');
      assert.equal(
        headerCartBadgeRenders,
        badgeRendersBeforeDismiss,
        'HeaderCartButton must not re-render on closeCart'
      );
    } finally {
      await act(async () => {
        root.unmount();
      });
      mock.timers.reset();
      dom.cleanup();
    }
  });

  it('hydrates cart from localStorage on mount and handles out-of-stock and variation pricing', async () => {
    const dom = installTestDom();
    mock.timers.enable({ apis: ['setTimeout'] });

    dom.localStorage.setItem(
      'sandra_gil_velas_cart',
      JSON.stringify([
        {
          id: 'persisted-1',
          nombre: 'Vela Guardada',
          precio: 30000,
          cantidad: 2,
          url_imagen: '/saved.webp',
          aroma: 'Vainilla',
          variacionId: null,
          variacionNombre: null,
          stock: 10,
          esBajoPedido: false,
        },
      ])
    );

    let latestCart!: ReturnType<typeof useCart>;
    function Reader() {
      latestCart = useCart();
      return null;
    }

    const root = createRoot(dom.container as unknown as Element);

    try {
      await act(async () => {
        root.render(React.createElement(CartProvider, null, React.createElement(Reader)));
      });

      assert.equal(latestCart.cartCount, 2);
      assert.equal(latestCart.cartTotal, 60000);

      // Out-of-stock product shows toast and does not add item or open drawer
      await act(async () => {
        latestCart.addToCart({
          id: 'oos-1',
          nombre: 'Vela Agotada',
          precio: 25000,
          url_imagen: '/oos.webp',
          stock: 0,
          esBajoPedido: false,
        });
      });
      assert.equal(latestCart.cartCount, 2);
      assert.equal(latestCart.isCartOpen, false);
      assert.equal(latestCart.toastMessage, '"Vela Agotada" está agotado');

      // Variation price overrides product price
      await act(async () => {
        latestCart.addToCart(
          {
            id: 'var-prod',
            nombre: 'Vela Premium',
            precio: 40000,
            url_imagen: '/base.webp',
            stock: 5,
            esBajoPedido: false,
          },
          1,
          'Canela',
          { id: 'v1', nombre: 'Grande', imagen: '/var.webp', precio: 55000 }
        );
      });
      assert.equal(latestCart.cartCount, 3);
      assert.equal(latestCart.cartTotal, 115000);
      assert.equal(latestCart.isCartOpen, true);

      // Decrementing quantity to 0 removes item
      await act(async () => {
        latestCart.updateQuantity('var-prod', 0, 'Canela', 'v1');
      });
      assert.equal(latestCart.cartCount, 2);
      assert.equal(latestCart.cartTotal, 60000);
    } finally {
      await act(async () => {
        root.unmount();
      });
      mock.timers.reset();
      dom.cleanup();
    }
  });
});
