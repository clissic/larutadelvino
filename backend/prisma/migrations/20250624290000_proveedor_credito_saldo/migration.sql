-- Saldo de crédito acumulado por proveedor (suma de NC confirmadas menos uso en compras)
ALTER TABLE "Proveedor" ADD COLUMN "credito" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- Crédito aplicado en cada compra (solo el monto efectivamente descontado)
ALTER TABLE "Compra" ADD COLUMN "creditoAplicado" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- Inicializar saldo desde notas de crédito confirmadas o aplicadas
UPDATE "Proveedor" p
SET "credito" = COALESCE((
  SELECT SUM(nc."subtotal")
  FROM "NotaCreditoProveedor" nc
  WHERE nc."proveedorId" = p.id
    AND nc.estado IN ('CONFIRMADA', 'APLICADA')
), 0);

-- Registrar crédito usado en compras recibidas (modelo anterior por NC vinculadas)
UPDATE "Compra" c
SET "creditoAplicado" = COALESCE((
  SELECT SUM(nc."subtotal")
  FROM "NotaCreditoProveedor" nc
  WHERE nc."compraId" = c.id
), 0)
WHERE c.estado = 'RECIBIDA';

-- Descontar crédito ya utilizado en compras recibidas
UPDATE "Proveedor" p
SET "credito" = GREATEST(0, p."credito" - COALESCE((
  SELECT SUM(c."creditoAplicado")
  FROM "Compra" c
  WHERE c."proveedorId" = p.id
    AND c.estado = 'RECIBIDA'
), 0));

-- Las NC pasan a ser solo historial: sin vínculo a compras ni estado aplicada
UPDATE "NotaCreditoProveedor"
SET estado = 'CONFIRMADA'
WHERE estado = 'APLICADA';

UPDATE "NotaCreditoProveedor"
SET "compraId" = NULL
WHERE "compraId" IS NOT NULL;
