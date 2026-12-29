import crypto from 'crypto';
import { z } from 'zod';
import {
  getAuthoritativeShippingCost,
  resolveShippingCity,
} from './colombia-cities';

export const CheckoutItemSchema = z.object({
  producto_id: z.string().uuid({ message: 'ID de producto inválido' }),
  cantidad: z.number().int().min(1, { message: 'La cantidad debe ser al menos 1' }),
  aroma: z.string().max(100).optional().nullable(),
  variacion_id: z.string().uuid().optional().nullable(),
  variacion_nombre: z.string().max(100).optional().nullable(),
  variacion_imagen: z
    .string()
    .url()
    .optional()
    .nullable()
    .or(z.string().max(500).optional().nullable()),
});

export const CheckoutPayloadSchema = z
  .object({
    cliente_nombre: z.string().trim().min(2, { message: 'Nombre muy corto' }).max(120),
    cliente_email: z.string().trim().email({ message: 'Correo electrónico inválido' }).max(120),
    cliente_telefono: z.string().trim().regex(/^3\d{9}$/, {
      message: 'El teléfono debe ser un número celular colombiano válido (10 dígitos iniciando por 3)',
    }),
    ciudad_id: z.string().trim().min(1).max(100).optional().nullable(),
    ciudad: z.string().trim().min(2).max(100).optional().nullable(),
    departamento: z.string().trim().max(100).optional().nullable(),
    region: z.string().trim().max(100).optional().nullable(),
    direccion_envio: z.string().trim().min(5, { message: 'Dirección muy corta' }).max(250),
    notas_entrega: z.string().trim().max(500).optional().nullable(),
    items: z.array(CheckoutItemSchema).min(1, { message: 'El carrito no puede estar vacío' }),
  })
  .refine((data) => Boolean(data.ciudad_id || data.ciudad), {
    message: 'La ciudad de envío es obligatoria',
    path: ['ciudad'],
  });

export interface CheckoutProductVariation {
  id: string;
  nombre: string;
  imagen: string;
  precio: number | null;
  activo: boolean;
}

export interface CheckoutProductRecord {
  id: string;
  nombre: string;
  precio: number | null;
  stock: number;
  esBajoPedido: boolean;
  variaciones: CheckoutProductVariation[];
}

export interface OrderItemToCreate {
  producto_id: string;
  cantidad: number;
  precio_unitario: number;
  aroma?: string;
  variacion_id?: string;
  variacion_nombre?: string;
  variacion_imagen?: string;
}

export interface CreateOrderInput {
  cliente_nombre: string;
  cliente_email: string;
  cliente_telefono: string;
  ciudad: string;
  direccion_envio: string;
  notas_entrega: string | null;
  total_productos: number;
  costo_envio: number;
  total_pagado: number;
  estado_pago: string;
  items: OrderItemToCreate[];
}

export interface CheckoutDependencies {
  findActiveProductsByIds: (productIds: string[]) => Promise<CheckoutProductRecord[]>;
  createOrder: (input: CreateOrderInput) => Promise<{ id: string }>;
  env: {
    NEXT_PUBLIC_WOMPI_PUBLIC_KEY?: string;
    WOMPI_INTEGRITY_SECRET?: string;
    WOMPI_CHECKOUT_URL?: string;
    NEXT_PUBLIC_BASE_URL?: string;
  };
}

export interface CheckoutResult {
  status: number;
  body: Record<string, unknown>;
}

export async function processCheckout(
  rawBody: unknown,
  deps: CheckoutDependencies
): Promise<CheckoutResult> {
  const parseResult = CheckoutPayloadSchema.safeParse(rawBody);

  if (!parseResult.success) {
    const errorMsg = parseResult.error.issues.map((e) => e.message).join(', ');
    return {
      status: 400,
      body: { error: `Validación fallida: ${errorMsg}` },
    };
  }

  const {
    cliente_nombre,
    cliente_email,
    cliente_telefono,
    ciudad_id,
    ciudad,
    departamento,
    region,
    direccion_envio,
    notas_entrega,
    items,
  } = parseResult.data;

  // 1. Strictly resolve shipping destination and compute authoritative server shipping cost
  const resolvedCity = resolveShippingCity({
    ciudadId: ciudad_id,
    ciudad,
    departamento: departamento || region,
  });

  if (!resolvedCity) {
    return {
      status: 400,
      body: {
        error: 'La ciudad o departamento de envío seleccionado no es válido o no tiene cobertura.',
      },
    };
  }

  const serverShippingCost = getAuthoritativeShippingCost(resolvedCity);

  // 2. Aggregate requested quantities per product before checking stock
  const requestedQuantitiesByProduct = new Map<string, number>();
  for (const item of items) {
    requestedQuantitiesByProduct.set(
      item.producto_id,
      (requestedQuantitiesByProduct.get(item.producto_id) ?? 0) + item.cantidad
    );
  }

  // 3. Fetch active products from database to verify real prices and aggregated stock
  const productIds = Array.from(requestedQuantitiesByProduct.keys());
  const dbProducts = await deps.findActiveProductsByIds(productIds);
  const productMap = new Map(dbProducts.map((p) => [p.id, p]));

  for (const [productoId, totalRequested] of requestedQuantitiesByProduct.entries()) {
    const dbProduct = productMap.get(productoId);
    if (!dbProduct) {
      return {
        status: 404,
        body: { error: `El producto con ID ${productoId} no está disponible.` },
      };
    }

    if (dbProduct.esBajoPedido || dbProduct.precio === null) {
      return {
        status: 400,
        body: {
          error: `El producto "${dbProduct.nombre}" es elaborado bajo pedido y requiere cotización previa por WhatsApp.`,
        },
      };
    }

    if (totalRequested > dbProduct.stock) {
      return {
        status: 400,
        body: {
          error: `Stock insuficiente para "${dbProduct.nombre}". Disponibles: ${dbProduct.stock}`,
        },
      };
    }
  }

  let calculatedTotalProductos = 0;
  const orderItemsToCreate: OrderItemToCreate[] = [];

  for (const item of items) {
    const dbProduct = productMap.get(item.producto_id)!;

    // Resolve variation if specified
    let unitPrice = dbProduct.precio!;
    let variacionDb: CheckoutProductVariation | undefined;

    if (item.variacion_id) {
      variacionDb = dbProduct.variaciones.find((v) => v.id === item.variacion_id);
      if (!variacionDb) {
        return {
          status: 400,
          body: {
            error: `La variación seleccionada para "${dbProduct.nombre}" no está disponible.`,
          },
        };
      }
      unitPrice = variacionDb.precio ?? dbProduct.precio!;
    }

    calculatedTotalProductos += unitPrice * item.cantidad;
    orderItemsToCreate.push({
      producto_id: dbProduct.id,
      cantidad: item.cantidad,
      precio_unitario: unitPrice,
      aroma: item.aroma ?? undefined,
      variacion_id: variacionDb?.id,
      variacion_nombre: variacionDb?.nombre,
      variacion_imagen: variacionDb?.imagen,
    });
  }

  const totalToPay = calculatedTotalProductos + serverShippingCost;
  const amountInCents = Math.round(totalToPay * 100);

  const publicKey = deps.env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY;
  const integritySecret = deps.env.WOMPI_INTEGRITY_SECRET;
  const wompiUrl = deps.env.WOMPI_CHECKOUT_URL || 'https://checkout.wompi.co/p/';
  const baseUrl = deps.env.NEXT_PUBLIC_BASE_URL || 'https://sandragilvelas.com';

  if (!publicKey || !integritySecret) {
    console.error(
      '❌ Variables de entorno de Wompi no configuradas: NEXT_PUBLIC_WOMPI_PUBLIC_KEY o WOMPI_INTEGRITY_SECRET faltantes.'
    );
    return {
      status: 500,
      body: { error: 'Error de configuración del servidor de pagos.' },
    };
  }

  // 4. Create the Pedido and its ItemPedido records
  const pedido = await deps.createOrder({
    cliente_nombre,
    cliente_email,
    cliente_telefono,
    ciudad: `${resolvedCity.name} (${resolvedCity.departamento})`,
    direccion_envio,
    notas_entrega: notas_entrega ?? null,
    total_productos: calculatedTotalProductos,
    costo_envio: serverShippingCost,
    total_pagado: totalToPay,
    estado_pago: 'pendiente',
    items: orderItemsToCreate,
  });

  // 5. Generate Wompi Integrity Signature
  // Format: SHA-256(reference + amountInCents + currency + integritySecret)
  const reference = pedido.id;
  const currency = 'COP';
  const signatureRaw = `${reference}${amountInCents}${currency}${integritySecret}`;
  const signature = crypto.createHash('sha256').update(signatureRaw).digest('hex');
  const redirectUrl = `${baseUrl}/checkout/confirmation?orderId=${pedido.id}`;

  return {
    status: 200,
    body: {
      success: true,
      reference,
      amountInCents,
      publicKey,
      signature,
      wompiUrl,
      redirectUrl,
    },
  };
}
