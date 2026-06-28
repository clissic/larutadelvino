-- Recalcular saldo de cuenta corriente de proveedores desde compras recibidas y pagos.
UPDATE "Proveedor" p
SET "saldoCuentaCorriente" = COALESCE((
  SELECT SUM(c.total)
  FROM "Compra" c
  WHERE c."proveedorId" = p.id
    AND c.estado = 'RECIBIDA'
), 0) - COALESCE((
  SELECT SUM(pg.monto)
  FROM "PagoProveedor" pg
  WHERE pg."proveedorId" = p.id
), 0);
