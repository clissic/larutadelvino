ALTER TABLE "Producto" ADD COLUMN "proveedorId" UUID;

UPDATE "Producto" SET "proveedorId" = (
  SELECT "id"
  FROM "Proveedor"
  WHERE "tipo" = 'BODEGA' AND "deletedAt" IS NULL
  ORDER BY "razonSocial"
  LIMIT 1
);

ALTER TABLE "Producto" DROP COLUMN "bodega";

DROP TYPE "BodegaProducto";

ALTER TABLE "Producto" ALTER COLUMN "proveedorId" SET NOT NULL;

ALTER TABLE "Producto"
  ADD CONSTRAINT "Producto_proveedorId_fkey"
  FOREIGN KEY ("proveedorId") REFERENCES "Proveedor"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "Producto_proveedorId_idx" ON "Producto"("proveedorId");
