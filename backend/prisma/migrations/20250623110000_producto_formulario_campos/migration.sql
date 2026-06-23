-- Nuevos campos de producto: línea, sigla, código de barras, presentación y embalaje
CREATE TYPE "PresentacionProducto" AS ENUM (
  'BOT_750ML',
  'BOT_1L',
  'BOT_1_5L',
  'BOT_2L',
  'PET_3L',
  'BIB_5L',
  'BIB_10L',
  'TETRA_1L'
);

CREATE TYPE "EmbalajeProducto" AS ENUM (
  'FUNDA_6_UN',
  'FUNDA_4_UN',
  'UNIDAD',
  'CAJA_12_UN'
);

ALTER TABLE "Producto" ADD COLUMN "linea" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Producto" ADD COLUMN "sigla" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Producto" ADD COLUMN "codigoBarra" TEXT;
ALTER TABLE "Producto" ADD COLUMN "presentacion" "PresentacionProducto" NOT NULL DEFAULT 'BOT_750ML';
ALTER TABLE "Producto" ADD COLUMN "embalaje" "EmbalajeProducto" NOT NULL DEFAULT 'UNIDAD';

UPDATE "Producto" SET
  linea = COALESCE(NULLIF(TRIM("marca"), ''), "nombre", ''),
  sigla = "codigo",
  presentacion = CASE "capacidadLitros"::numeric
    WHEN 0.75 THEN 'BOT_750ML'::"PresentacionProducto"
    WHEN 1 THEN (
      CASE
        WHEN "tipoEnvase"::text = 'TETRA' THEN 'TETRA_1L'
        ELSE 'BOT_1L'
      END
    )::"PresentacionProducto"
    WHEN 1.5 THEN 'BOT_1_5L'::"PresentacionProducto"
    WHEN 2 THEN 'BOT_2L'::"PresentacionProducto"
    WHEN 3 THEN 'PET_3L'::"PresentacionProducto"
    WHEN 5 THEN 'BIB_5L'::"PresentacionProducto"
    WHEN 10 THEN 'BIB_10L'::"PresentacionProducto"
    ELSE 'BOT_750ML'::"PresentacionProducto"
  END;

UPDATE "Producto" SET "nombre" = TRIM("linea" || ' ' || "sigla");

UPDATE "Producto" SET "volumenUnidadBase" = CASE "presentacion"::text
  WHEN 'BOT_750ML' THEN 0.75
  WHEN 'BOT_1L' THEN 1
  WHEN 'BOT_1_5L' THEN 1.5
  WHEN 'BOT_2L' THEN 2
  WHEN 'PET_3L' THEN 3
  WHEN 'BIB_5L' THEN 5
  WHEN 'BIB_10L' THEN 10
  WHEN 'TETRA_1L' THEN 1
END;

ALTER TABLE "Producto" DROP COLUMN "marca";
ALTER TABLE "Producto" DROP COLUMN "tipoEnvase";
ALTER TABLE "Producto" DROP COLUMN "capacidadLitros";

ALTER TABLE "Producto" ALTER COLUMN "linea" DROP DEFAULT;
ALTER TABLE "Producto" ALTER COLUMN "sigla" DROP DEFAULT;
ALTER TABLE "Producto" ALTER COLUMN "presentacion" DROP DEFAULT;
ALTER TABLE "Producto" ALTER COLUMN "embalaje" DROP DEFAULT;
