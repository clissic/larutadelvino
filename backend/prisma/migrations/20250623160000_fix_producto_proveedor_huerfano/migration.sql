UPDATE "Producto"
SET "proveedorId" = (
  SELECT "id"
  FROM "Proveedor"
  WHERE "tipo" = 'BODEGA'
    AND "deletedAt" IS NULL
    AND "activo" = true
  ORDER BY "razonSocial"
  LIMIT 1
)
WHERE "proveedorId" NOT IN (
  SELECT "id"
  FROM "Proveedor"
  WHERE "deletedAt" IS NULL
);
