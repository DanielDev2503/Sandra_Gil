import { after, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import {
  decrementProductStocksBatch,
  processWompiWebhook,
  sendAutomationWebhook,
} from '@/lib/wompi-webhook';
import { sendGa4ServerPurchase } from '@/lib/ga4-server';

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
            decrementProductStocks: (decrements) => decrementProductStocksBatch(tx, decrements),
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
      scheduleAfter: after,
      notifyAutomation: (url, payload) => sendAutomationWebhook(url, payload),
      notifyGa4Purchase: (order, transactionId) =>
        sendGa4ServerPurchase(order, transactionId),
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
