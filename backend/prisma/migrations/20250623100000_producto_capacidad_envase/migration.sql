-- Capacidad en litros y tipos de envase actualizados
ALTER TABLE "Producto" ADD COLUMN IF NOT EXISTS "capacidadLitros" DECIMAL(10,4) NOT NULL DEFAULT 0.75;

ALTER TABLE "Producto" DROP COLUMN IF EXISTS "unidadVenta";

DROP TYPE IF EXISTS "UnidadVenta";

-- Reemplazar FUNDA por BIDON en TipoPresentacion
DO $$ BEGIN
  CREATE TYPE "TipoPresentacion_new" AS ENUM ('BOTELLA', 'TETRA', 'CAJA', 'BIDON');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Producto" ALTER COLUMN "tipoEnvase" DROP DEFAULT;

ALTER TABLE "Producto"
  ALTER COLUMN "tipoEnvase" TYPE "TipoPresentacion_new"
  USING (
    CASE "tipoEnvase"::text
      WHEN 'FUNDA' THEN 'BIDON'::"TipoPresentacion_new"
      ELSE "tipoEnvase"::text::"TipoPresentacion_new"
    END
  );

ALTER TABLE "Presentacion"
  ALTER COLUMN "tipo" TYPE "TipoPresentacion_new"
  USING (
    CASE "tipo"::text
      WHEN 'FUNDA' THEN 'BIDON'::"TipoPresentacion_new"
      ELSE "tipo"::text::"TipoPresentacion_new"
    END
  );

DROP TYPE "TipoPresentacion";
ALTER TYPE "TipoPresentacion_new" RENAME TO "TipoPresentacion";

ALTER TABLE "Producto" ALTER COLUMN "tipoEnvase" SET DEFAULT 'BOTELLA';

-- Mantener volumenUnidadBase alineado con la capacidad
UPDATE "Producto" SET "volumenUnidadBase" = "capacidadLitros";
