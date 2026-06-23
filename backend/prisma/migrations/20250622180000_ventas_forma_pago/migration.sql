-- Forma de pago en ventas
CREATE TYPE "FormaPagoVenta" AS ENUM ('CONTADO', 'CUENTA_CORRIENTE');

ALTER TABLE "Venta" ADD COLUMN "formaPago" "FormaPagoVenta";
ALTER TABLE "Venta" ADD COLUMN "medioPago" "MedioPago";

-- Simplificar detalle de venta
ALTER TABLE "VentaDetalle" DROP CONSTRAINT IF EXISTS "VentaDetalle_presentacionId_fkey";
ALTER TABLE "VentaDetalle" DROP COLUMN IF EXISTS "presentacionId";
ALTER TABLE "VentaDetalle" DROP COLUMN IF EXISTS "cantidadUnidadBase";
