-- Idempotent index synchronization migration for the shared PostgreSQL database
-- (Sandra_Gil storefront + sandra-gil-admin).
--
-- IMPORTANT: Standard CREATE INDEX acquires a PostgreSQL SHARE lock that blocks
-- table writes during index creation. Apply this migration once during a
-- low-traffic window. Because every statement uses IF NOT EXISTS, re-running
-- the migration is safe and idempotent.

-- Producto: single-column, composite B-tree, and GIN array indexes
CREATE INDEX IF NOT EXISTS "Producto_esRecordatorio_idx" ON "Producto"("esRecordatorio");
CREATE INDEX IF NOT EXISTS "Producto_activo_idx" ON "Producto"("activo");
CREATE INDEX IF NOT EXISTS "Producto_tipo_idx" ON "Producto"("tipo");
CREATE INDEX IF NOT EXISTS "Producto_temporada_idx" ON "Producto"("temporada");
CREATE INDEX IF NOT EXISTS "Producto_esBajoPedido_idx" ON "Producto"("esBajoPedido");
CREATE INDEX IF NOT EXISTS "Producto_nombre_idx" ON "Producto"("nombre");
CREATE INDEX IF NOT EXISTS "Producto_activo_stock_idx" ON "Producto"("activo", "stock");
CREATE INDEX IF NOT EXISTS "Producto_activo_esBajoPedido_idx" ON "Producto"("activo", "esBajoPedido");
CREATE INDEX IF NOT EXISTS "Producto_activo_esBajoPedido_nombre_idx" ON "Producto"("activo", "esBajoPedido", "nombre");
CREATE INDEX IF NOT EXISTS "Producto_activo_tipo_idx" ON "Producto"("activo", "tipo");
CREATE INDEX IF NOT EXISTS "Producto_tiposRecordatorio_idx" ON "Producto" USING GIN ("tiposRecordatorio");

-- Pedido: date and status filter indexes
CREATE INDEX IF NOT EXISTS "Pedido_creado_en_idx" ON "Pedido"("creado_en");
CREATE INDEX IF NOT EXISTS "Pedido_creado_en_estado_pago_idx" ON "Pedido"("creado_en", "estado_pago");
CREATE INDEX IF NOT EXISTS "Pedido_estado_pago_idx" ON "Pedido"("estado_pago");
CREATE INDEX IF NOT EXISTS "Pedido_estado_envio_idx" ON "Pedido"("estado_envio");

-- ItemPedido: foreign-key indexes for order & webhook joins
CREATE INDEX IF NOT EXISTS "ItemPedido_pedido_id_idx" ON "ItemPedido"("pedido_id");
CREATE INDEX IF NOT EXISTS "ItemPedido_producto_id_idx" ON "ItemPedido"("producto_id");

-- Resena: foreign-key index and descending creado_en index for homepage reviews
CREATE INDEX IF NOT EXISTS "Resena_producto_id_idx" ON "Resena"("producto_id");
CREATE INDEX IF NOT EXISTS "Resena_creado_en_idx" ON "Resena"("creado_en" DESC);

-- ColeccionProducto: collection ordering and product foreign-key indexes
CREATE INDEX IF NOT EXISTS "ColeccionProducto_coleccionId_orden_idx" ON "ColeccionProducto"("coleccionId", "orden");
CREATE INDEX IF NOT EXISTS "ColeccionProducto_productoId_idx" ON "ColeccionProducto"("productoId");
