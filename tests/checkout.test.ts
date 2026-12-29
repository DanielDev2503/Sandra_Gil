import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  getAuthoritativeShippingCost,
  resolveShippingCity,
} from '../lib/colombia-cities';
import {
  processCheckout,
  type CheckoutDependencies,
  type CheckoutProductRecord,
  type CreateOrderInput,
} from '../lib/checkout';

const PRODUCT_UUID = '11111111-1111-4111-8111-111111111111';
const VARIATION_A_UUID = '22222222-2222-4222-8222-222222222222';
const VARIATION_B_UUID = '33333333-3333-4333-8333-333333333333';
const ORDER_UUID = '44444444-4444-4444-8444-444444444444';

function createMockDeps(
  products: CheckoutProductRecord[],
  onCreateOrder?: (input: CreateOrderInput) => void
): CheckoutDependencies {
  return {
    findActiveProductsByIds: async (ids: string[]) =>
      products.filter((p) => ids.includes(p.id)),
    createOrder: async (input: CreateOrderInput) => {
      onCreateOrder?.(input);
      return { id: ORDER_UUID };
    },
    env: {
      NEXT_PUBLIC_WOMPI_PUBLIC_KEY: 'pub_test_123',
      WOMPI_INTEGRITY_SECRET: 'test_integrity_secret',
      WOMPI_CHECKOUT_URL: 'https://checkout.wompi.co/p/',
      NEXT_PUBLIC_BASE_URL: 'https://sandragilvelas.com',
    },
  };
}

describe('resolveShippingCity', () => {
  it('resolves valid destinations by ciudadId', () => {
    const medellin = resolveShippingCity({ ciudadId: 'medellin' });
    assert.ok(medellin);
    assert.equal(medellin.id, 'medellin');
    assert.equal(getAuthoritativeShippingCost(medellin), 9000);

    const leticia = resolveShippingCity({ ciudadId: 'leticia' });
    assert.ok(leticia);
    assert.equal(leticia.id, 'leticia');
    assert.equal(getAuthoritativeShippingCost(leticia), 24000);

    const bogota = resolveShippingCity({ ciudadId: 'bogota' });
    assert.ok(bogota);
    assert.equal(bogota.id, 'bogota');
    assert.equal(getAuthoritativeShippingCost(bogota), 0);
  });

  it('resolves destinations by normalized ciudad and departamento without accents or case sensitivity', () => {
    const medellin = resolveShippingCity({
      ciudad: '  medellin ',
      departamento: 'ANTIOQUIA',
    });
    assert.ok(medellin);
    assert.equal(medellin.id, 'medellin');
    assert.equal(getAuthoritativeShippingCost(medellin), 9000);

    const bogota = resolveShippingCity({
      ciudad: 'Bogota D.C.',
      departamento: 'bogota d.c.',
    });
    assert.ok(bogota);
    assert.equal(bogota.id, 'bogota');
    assert.equal(getAuthoritativeShippingCost(bogota), 0);
  });

  it('returns null for unknown cities or mismatched ciudadId/ciudad/departamento', () => {
    assert.equal(resolveShippingCity({ ciudadId: 'ciudad-inexistente' }), null);
    assert.equal(
      resolveShippingCity({ ciudad: 'Narnia', departamento: 'Fantasía' }),
      null
    );
    assert.equal(
      resolveShippingCity({ ciudad: 'Medellín', departamento: 'Cundinamarca' }),
      null
    );
    assert.equal(
      resolveShippingCity({
        ciudadId: 'bogota',
        ciudad: 'Medellín',
        departamento: 'Antioquia',
      }),
      null
    );
  });
});

describe('processCheckout shipping enforcement and aggregated stock checks', () => {
  const baseProduct: CheckoutProductRecord = {
    id: PRODUCT_UUID,
    nombre: 'Vela Artesanal Lavanda',
    precio: 50000,
    stock: 2,
    esBajoPedido: false,
    variaciones: [
      {
        id: VARIATION_A_UUID,
        nombre: 'Envase Ámbar',
        imagen: 'https://example.com/ambar.jpg',
        precio: 50000,
        activo: true,
      },
      {
        id: VARIATION_B_UUID,
        nombre: 'Envase Blanco',
        imagen: 'https://example.com/blanco.jpg',
        precio: 55000,
        activo: true,
      },
    ],
  };

  it('enforces NACIONAL shipping (9,000 COP) for Medellín even when client sends costo_envio: 0', async () => {
    let createdOrder: CreateOrderInput | null = null;
    const deps = createMockDeps([baseProduct], (input) => {
      createdOrder = input;
    });

    const result = await processCheckout(
      {
        cliente_nombre: 'Ana Prueba',
        cliente_email: 'ana@example.com',
        cliente_telefono: '3001234567',
        ciudad: 'Medellín',
        departamento: 'Antioquia',
        direccion_envio: 'Calle 10 # 20-30',
        costo_envio: 0,
        items: [{ producto_id: PRODUCT_UUID, cantidad: 1 }],
      },
      deps
    );

    assert.equal(result.status, 200);
    assert.equal(result.body.amountInCents, 5900000);
    assert.ok(createdOrder);
    const savedOrder = createdOrder as CreateOrderInput;
    assert.equal(savedOrder.costo_envio, 9000);
    assert.equal(savedOrder.total_productos, 50000);
    assert.equal(savedOrder.total_pagado, 59000);
    assert.equal(savedOrder.ciudad, 'Medellín (Antioquia)');

    const expectedSig = crypto
      .createHash('sha256')
      .update(`${ORDER_UUID}5900000COPtest_integrity_secret`)
      .digest('hex');
    assert.equal(result.body.signature, expectedSig);
  });

  it('enforces ESPECIAL shipping (24,000 COP) for Leticia even when client sends costo_envio: 0', async () => {
    let createdOrder: CreateOrderInput | null = null;
    const deps = createMockDeps([baseProduct], (input) => {
      createdOrder = input;
    });

    const result = await processCheckout(
      {
        cliente_nombre: 'Ana Prueba',
        cliente_email: 'ana@example.com',
        cliente_telefono: '3001234567',
        ciudad_id: 'leticia',
        ciudad: 'Leticia',
        departamento: 'Amazonas',
        direccion_envio: 'Carrera 5 # 10-20',
        costo_envio: 0,
        items: [{ producto_id: PRODUCT_UUID, cantidad: 1 }],
      },
      deps
    );

    assert.equal(result.status, 200);
    assert.equal(result.body.amountInCents, 7400000);
    assert.ok(createdOrder);
    const savedOrder = createdOrder as CreateOrderInput;
    assert.equal(savedOrder.costo_envio, 24000);
    assert.equal(savedOrder.total_pagado, 74000);
  });

  it('returns HTTP 400 for unknown shipping destination and does not create an order', async () => {
    let orderCreated = false;
    const deps = createMockDeps([baseProduct], () => {
      orderCreated = true;
    });

    const result = await processCheckout(
      {
        cliente_nombre: 'Ana Prueba',
        cliente_email: 'ana@example.com',
        cliente_telefono: '3001234567',
        ciudad: 'Ciudad Ficticia',
        departamento: 'Departamento Ficticio',
        direccion_envio: 'Calle 10 # 20-30',
        costo_envio: 0,
        items: [{ producto_id: PRODUCT_UUID, cantidad: 1 }],
      },
      deps
    );

    assert.equal(result.status, 400);
    assert.equal(orderCreated, false);
  });

  it('rejects duplicate producto_id entries whose combined quantity exceeds stock with HTTP 400', async () => {
    let orderCreated = false;
    const deps = createMockDeps([baseProduct], () => {
      orderCreated = true;
    });

    const result = await processCheckout(
      {
        cliente_nombre: 'Ana Prueba',
        cliente_email: 'ana@example.com',
        cliente_telefono: '3001234567',
        ciudad: 'Bogotá D.C.',
        departamento: 'Bogotá D.C.',
        direccion_envio: 'Carrera 7 # 40-50',
        costo_envio: 0,
        items: [
          { producto_id: PRODUCT_UUID, cantidad: 2 },
          { producto_id: PRODUCT_UUID, cantidad: 2 },
        ],
      },
      deps
    );

    assert.equal(result.status, 400);
    assert.match(String(result.body.error), /Stock insuficiente/i);
    assert.equal(orderCreated, false);
  });

  it('preserves distinct ItemPedido rows for different variations/aromas when combined quantity is within stock', async () => {
    let createdOrder: CreateOrderInput | null = null;
    const deps = createMockDeps([baseProduct], (input) => {
      createdOrder = input;
    });

    const result = await processCheckout(
      {
        cliente_nombre: 'Ana Prueba',
        cliente_email: 'ana@example.com',
        cliente_telefono: '3001234567',
        ciudad_id: 'bogota',
        ciudad: 'Bogotá D.C.',
        departamento: 'Bogotá D.C.',
        direccion_envio: 'Carrera 7 # 40-50',
        items: [
          {
            producto_id: PRODUCT_UUID,
            cantidad: 1,
            aroma: 'Lavanda',
            variacion_id: VARIATION_A_UUID,
          },
          {
            producto_id: PRODUCT_UUID,
            cantidad: 1,
            aroma: 'Vainilla',
            variacion_id: VARIATION_B_UUID,
          },
        ],
      },
      deps
    );

    assert.equal(result.status, 200);
    assert.equal(result.body.amountInCents, 10500000);
    assert.ok(createdOrder);
    const savedOrder = createdOrder as CreateOrderInput;
    assert.equal(savedOrder.items.length, 2);
    assert.equal(savedOrder.items[0].variacion_id, VARIATION_A_UUID);
    assert.equal(savedOrder.items[0].aroma, 'Lavanda');
    assert.equal(savedOrder.items[1].variacion_id, VARIATION_B_UUID);
    assert.equal(savedOrder.items[1].aroma, 'Vainilla');
  });
});
