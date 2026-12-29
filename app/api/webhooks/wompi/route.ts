import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { processWompiWebhook } from '@/lib/wompi-webhook';

export async function POST(req: Request) {
  try {
    const rawPayload = await req.json();

    const result = await processWompiWebhook(rawPayload, {
      findOrderById: (orderId) =>
        prisma.pedido.findUnique({
          where: { id: orderId },
          include: { items: { include: { producto: true } } },
        }),
      runTransaction: (fn) =>
        prisma.$transaction(async (tx) =>
          fn({
            markOrderPaidIfNotPaid: async (orderId, transactionId) => {
              const updated = await tx.pedido.updateMany({
                where: {
                  id: orderId,
                  estado_pago: { not: 'pagado' },
                },
                data: {
                  estado_pago: 'pagado',
                  id_transaccion_wompi: transactionId,
                },
              });
              return updated.count;
            },
            findProductById: (productId) =>
              tx.producto.findUnique({
                where: { id: productId },
                select: { id: true, nombre: true, stock: true },
              }),
            updateProductStock: async (productId, stock) => {
              await tx.producto.update({
                where: { id: productId },
                data: { stock },
              });
            },
          })
        ),
      markOrderFailedIfNotPaid: async (orderId, transactionId) => {
        const updated = await prisma.pedido.updateMany({
          where: {
            id: orderId,
            estado_pago: { not: 'pagado' },
          },
          data: {
            estado_pago: 'fallido',
            id_transaccion_wompi: transactionId,
          },
        });
        return updated.count;
      },
      revalidatePath,
      notifyAutomation: async (url, payload) => {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        return { ok: response.ok, statusText: response.statusText };
      },
      env: {
        WOMPI_EVENTS_SECRET: process.env.WOMPI_EVENTS_SECRET,
        MAKE_WEBHOOK_URL: process.env.MAKE_WEBHOOK_URL,
      },
    });

    return NextResponse.json(result.body, { status: result.status });
  } catch (error: unknown) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { error: 'Error interno al procesar el webhook.' },
      { status: 500 }
    );
  }
}
