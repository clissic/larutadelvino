-- Simplificar detalle de compra (sin presentación)
ALTER TABLE "CompraDetalle" DROP CONSTRAINT IF EXISTS "CompraDetalle_presentacionId_fkey";
ALTER TABLE "CompraDetalle" DROP COLUMN IF EXISTS "presentacionId";
ALTER TABLE "CompraDetalle" DROP COLUMN IF EXISTS "cantidadUnidadBase";
