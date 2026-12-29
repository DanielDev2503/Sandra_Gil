import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { processCheckout } from '@/lib/checkout';

export async function POST(req: Request) {
  try {
    const rawBody = await req.json();

    const result = await processCheckout(rawBody, {
      findActiveProductsByIds: (productIds) =>
        prisma.producto.findMany({
          where: {
            id: { in: productIds },
            activo: true,
          },
          select: {
            id: true,
            nombre: true,
            precio: true,
            stock: true,
            esBajoPedido: true,
            variaciones: {
              where: { activo: true },
              select: {
                id: true,
                nombre: true,
                imagen: true,
                precio: true,
                activo: true,
              },
            },
          },
        }),
      createOrder: (input) =>
        prisma.$transaction(async (tx) => {
          return tx.pedido.create({
            data: {
              cliente_nombre: input.cliente_nombre,
              cliente_email: input.cliente_email,
              cliente_telefono: input.cliente_telefono,
              ciudad: input.ciudad,
              direccion_envio: input.direccion_envio,
              notas_entrega: input.notas_entrega,
              total_productos: input.total_productos,
              costo_envio: input.costo_envio,
              total_pagado: input.total_pagado,
              estado_pago: input.estado_pago,
              items: {
                create: input.items,
              },
            },
            select: {
              id: true,
            },
          });
        }),
      env: {
        NEXT_PUBLIC_WOMPI_PUBLIC_KEY: process.env.NEXT_PUBLIC_WOMPI_PUBLIC_KEY,
        WOMPI_INTEGRITY_SECRET: process.env.WOMPI_INTEGRITY_SECRET,
        WOMPI_CHECKOUT_URL: process.env.WOMPI_CHECKOUT_URL,
        NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL,
      },
    });

    return NextResponse.json(result.body, { status: result.status });
  } catch (error: unknown) {
    console.error('Checkout error:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor al procesar la orden.' },
      { status: 500 }
    );
  }
}
