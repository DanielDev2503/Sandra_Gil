import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

// Instantiate Prisma for Supabase PostgreSQL
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.POSTGRES_PRISMA_URL || process.env.DATABASE_URL! }) });



async function sendSignedWebhook(pedidoId: string, totalPagado: number, webhookSecret: string) {
  const transactionId = `test-tx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const amountInCents = Math.round(totalPagado * 100);
  const status = 'APPROVED';
  const timestamp = Math.floor(Date.now() / 1000);
  const checksum = crypto
    .createHash('sha256')
    .update(`${transactionId}${status}${amountInCents}${timestamp}${webhookSecret}`)
    .digest('hex');

  const webhookPayload = {
    event: 'transaction.updated',
    data: {
      transaction: {
        id: transactionId,
        amount_in_cents: amountInCents,
        currency: 'COP',
        reference: pedidoId,
        status,
      },
    },
    timestamp,
    signature: {
      properties: ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'],
      checksum,
    },
  };

  const response = await fetch('http://localhost:3000/api/webhooks/wompi', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(webhookPayload),
  });

  if (!response.ok) {
    throw new Error(`Servidor respondió con código ${response.status}: ${await response.text()}`);
  }

  return transactionId;
}

async function runTest() {
  console.log('🧪 Iniciando prueba de verificación de webhook de Wompi (batch stock decrements)...');

  const webhookSecret = process.env.WOMPI_EVENTS_SECRET;
  if (!webhookSecret) {
    console.error('❌ WOMPI_EVENTS_SECRET no está configurada. Define la variable de entorno para firmar el webhook de prueba.');
    process.exit(1);
  }

  // 1. Find seed products (at least 2 for multi-item + duplicate line tests)
  const products = await prisma.producto.findMany({
    take: 3,
    orderBy: { id: 'asc' },
  });

  if (products.length === 0) {
    console.error('❌ No se encontraron productos semilla en la base de datos.');
    process.exit(1);
  }

  const primaryProduct = products[0];
  const secondaryProduct = products[1] ?? products[0];
  const originalStocks = new Map(products.map((p) => [p.id, p.stock]));
  const createdOrderIds: string[] = [];

  try {
    // Ensure deterministic starting stock for verification
    await prisma.producto.update({ where: { id: primaryProduct.id }, data: { stock: 10 } });
    if (secondaryProduct.id !== primaryProduct.id) {
      await prisma.producto.update({ where: { id: secondaryProduct.id }, data: { stock: 2 } });
    }

    const primaryPrice = primaryProduct.precio ?? 45000;
    const secondaryPrice = secondaryProduct.precio ?? 35000;

    // 2. Create a pending Pedido with duplicate producto_id lines + zero-floor clamping on secondary product
    const itemsToCreate = [
      { producto_id: primaryProduct.id, cantidad: 2, precio_unitario: primaryPrice, aroma: 'Lavanda' },
      { producto_id: primaryProduct.id, cantidad: 3, precio_unitario: primaryPrice, aroma: 'Vainilla' },
      ...(secondaryProduct.id !== primaryProduct.id
        ? [{ producto_id: secondaryProduct.id, cantidad: 5, precio_unitario: secondaryPrice, aroma: 'Rosas' }]
        : []),
    ];

    const totalProductos = itemsToCreate.reduce(
      (sum, item) => sum + item.cantidad * item.precio_unitario,
      0
    );
    const costoEnvio = 8000;
    const totalPagado = totalProductos + costoEnvio;

    const pedido = await prisma.pedido.create({
      data: {
        cliente_nombre: 'Test Webhook User',
        cliente_email: 'test_webhook@example.com',
        cliente_telefono: '3009999999',
        ciudad: 'Bogotá (Bogotá)',
        direccion_envio: 'Calle Ficticia 123',
        notas_entrega: 'Test batch stock decrements',
        total_productos: totalProductos,
        costo_envio: costoEnvio,
        total_pagado: totalPagado,
        estado_pago: 'pendiente',
        items: { create: itemsToCreate },
      },
    });
    createdOrderIds.push(pedido.id);

    console.log(`📝 Creado Pedido de Prueba: ${pedido.id} (${itemsToCreate.length} líneas)`);

    // 3. Send signed APPROVED webhook
    const startedAt = performance.now();
    const txId = await sendSignedWebhook(pedido.id, totalPagado, webhookSecret);
    const elapsedMs = Math.round(performance.now() - startedAt);
    console.log(`✅ Webhook procesado en ${elapsedMs}ms (tx: ${txId}).`);

    // 4. Verify database changes
    const updatedPedido = await prisma.pedido.findUnique({ where: { id: pedido.id } });
    const updatedPrimary = await prisma.producto.findUnique({ where: { id: primaryProduct.id } });
    const updatedSecondary =
      secondaryProduct.id !== primaryProduct.id
        ? await prisma.producto.findUnique({ where: { id: secondaryProduct.id } })
        : null;

    if (!updatedPedido || !updatedPrimary) {
      throw new Error('No se pudo volver a consultar el pedido o producto de la base de datos.');
    }

    const expectedPrimaryStock = 5; // 10 - (2 + 3)
    const isOrderOk = updatedPedido.estado_pago === 'pagado' && updatedPedido.id_transaccion_wompi === txId;
    const isPrimaryOk = updatedPrimary.stock === expectedPrimaryStock;
    const isSecondaryOk = updatedSecondary ? updatedSecondary.stock === 0 : true; // clamped 2 - 5 -> 0

    console.log('\n🔍 --- RESULTADOS DE LA PRUEBA ---');
    console.log(`Estado del Pedido (Esperado: "pagado"): "${updatedPedido.estado_pago}"`);
    console.log(`Stock "${primaryProduct.nombre}" (Esperado: ${expectedPrimaryStock}): ${updatedPrimary.stock}`);
    if (updatedSecondary) {
      console.log(`Stock "${secondaryProduct.nombre}" clamp a 0 (Esperado: 0): ${updatedSecondary.stock}`);
    }

    if (isOrderOk && isPrimaryOk && isSecondaryOk) {
      console.log('🎉 ¡PRUEBA EXITOSA! Stock agregado y clamping verificados correctamente.\n');
    } else {
      console.error('❌ ¡PRUEBA FALLIDA! Los valores de la base de datos no coinciden con los esperados.\n');
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('❌ Error durante la ejecución del test:', error);
    process.exitCode = 1;
  } finally {
    for (const orderId of createdOrderIds) {
      await prisma.pedido.delete({ where: { id: orderId } }).catch(() => undefined);
    }
    for (const [productId, stock] of originalStocks.entries()) {
      await prisma.producto.update({ where: { id: productId }, data: { stock } }).catch(() => undefined);
    }
    console.log('🧹 Limpieza completada: Pedidos eliminados y stocks restaurados.');
    await prisma.$disconnect();
  }
}

runTest();
