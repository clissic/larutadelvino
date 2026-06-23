-- Eliminar tabla de stock manual
DROP TABLE IF EXISTS "Stock";

-- Actualizar movimientos de stock
ALTER TABLE "MovimientoStock" DROP CONSTRAINT IF EXISTS "MovimientoStock_presentacionId_fkey";
ALTER TABLE "MovimientoStock" DROP COLUMN IF EXISTS "presentacionId";
ALTER TABLE "MovimientoStock" DROP COLUMN IF EXISTS "referenciaTipo";
ALTER TABLE "MovimientoStock" ALTER COLUMN "referenciaId" DROP NOT NULL;

ALTER TABLE "MovimientoStock" RENAME COLUMN "cantidadUnidadBase" TO "cantidad";

DROP INDEX IF EXISTS "MovimientoStock_referenciaTipo_referenciaId_idx";

-- Reemplazar enum de tipos de movimiento
ALTER TYPE "TipoMovimientoStock" RENAME TO "TipoMovimientoStock_old";

CREATE TYPE "TipoMovimientoStock" AS ENUM ('COMPRA', 'VENTA', 'AJUSTE', 'INVENTARIO');

ALTER TABLE "MovimientoStock"
  ALTER COLUMN "tipo" TYPE "TipoMovimientoStock"
  USING (
    CASE "tipo"::text
      WHEN 'ENTRADA_COMPRA' THEN 'COMPRA'::"TipoMovimientoStock"
      WHEN 'SALIDA_VENTA' THEN 'VENTA'::"TipoMovimientoStock"
      WHEN 'AJUSTE' THEN 'AJUSTE'::"TipoMovimientoStock"
      WHEN 'TRANSFERENCIA_ENTRADA' THEN 'AJUSTE'::"TipoMovimientoStock"
      WHEN 'TRANSFERENCIA_SALIDA' THEN 'AJUSTE'::"TipoMovimientoStock"
      ELSE 'AJUSTE'::"TipoMovimientoStock"
    END
  );

DROP TYPE "TipoMovimientoStock_old";

CREATE INDEX "MovimientoStock_tipo_idx" ON "MovimientoStock"("tipo");
