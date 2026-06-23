CREATE TYPE "BodegaProducto" AS ENUM ('VUDU', 'VZ');

ALTER TABLE "Producto" ADD COLUMN "bodega" "BodegaProducto" NOT NULL DEFAULT 'VUDU';

ALTER TABLE "Producto" ALTER COLUMN "bodega" DROP DEFAULT;
