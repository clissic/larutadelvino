-- Reemplazar ubicaciones de ejemplo por sucursales reales del negocio.

UPDATE "Ubicacion"
SET
  "activo" = false,
  "deletedAt" = CURRENT_TIMESTAMP,
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "nombre" IN ('Bodega Norte', 'Bodega Sur', 'Depósito Central')
  AND "deletedAt" IS NULL;

INSERT INTO "Ubicacion" ("id", "nombre", "tipo", "direccion", "activo", "createdAt", "updatedAt")
SELECT gen_random_uuid(), 'Paysandú', 'DEPOSITO', 'Paysandú, Uruguay', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (
  SELECT 1 FROM "Ubicacion" WHERE "nombre" = 'Paysandú' AND "deletedAt" IS NULL
);

INSERT INTO "Ubicacion" ("id", "nombre", "tipo", "direccion", "activo", "createdAt", "updatedAt")
SELECT gen_random_uuid(), 'Fray Bentos', 'DEPOSITO', 'Fray Bentos, Uruguay', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (
  SELECT 1 FROM "Ubicacion" WHERE "nombre" = 'Fray Bentos' AND "deletedAt" IS NULL
);
