-- Reasignar compras y stock histórico de ubicaciones retiradas a Paysandú.

DO $$
DECLARE
  paysandu_id UUID;
  legacy_ids UUID[];
BEGIN
  SELECT id
  INTO paysandu_id
  FROM "Ubicacion"
  WHERE nombre = 'Paysandú' AND "deletedAt" IS NULL
  LIMIT 1;

  IF paysandu_id IS NULL THEN
    RAISE EXCEPTION 'Ubicación Paysandú no encontrada. Ejecutá primero la migración de sucursales.';
  END IF;

  SELECT ARRAY_AGG(id)
  INTO legacy_ids
  FROM "Ubicacion"
  WHERE nombre IN ('Bodega Norte', 'Bodega Sur', 'Depósito Central');

  IF legacy_ids IS NULL OR array_length(legacy_ids, 1) IS NULL THEN
    RETURN;
  END IF;

  UPDATE "Compra"
  SET
    "ubicacionDestinoId" = paysandu_id,
    "updatedAt" = CURRENT_TIMESTAMP
  WHERE "ubicacionDestinoId" = ANY (legacy_ids);

  UPDATE "Venta"
  SET
    "ubicacionOrigenId" = paysandu_id,
    "updatedAt" = CURRENT_TIMESTAMP
  WHERE "ubicacionOrigenId" = ANY (legacy_ids);

  UPDATE "MovimientoStock"
  SET "ubicacionId" = paysandu_id
  WHERE "ubicacionId" = ANY (legacy_ids);
END $$;
