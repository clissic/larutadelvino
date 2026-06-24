-- Retirar Fray Bentos y consolidar su stock histórico en Paysandú.

DO $$
DECLARE
  paysandu_id UUID;
  retirada_ids UUID[];
BEGIN
  SELECT id
  INTO paysandu_id
  FROM "Ubicacion"
  WHERE nombre = 'Paysandú' AND "deletedAt" IS NULL
  LIMIT 1;

  SELECT ARRAY_AGG(id)
  INTO retirada_ids
  FROM "Ubicacion"
  WHERE nombre = 'Fray Bentos';

  IF paysandu_id IS NOT NULL AND retirada_ids IS NOT NULL THEN
    UPDATE "Compra"
    SET
      "ubicacionDestinoId" = paysandu_id,
      "updatedAt" = CURRENT_TIMESTAMP
    WHERE "ubicacionDestinoId" = ANY (retirada_ids);

    UPDATE "Venta"
    SET
      "ubicacionOrigenId" = paysandu_id,
      "updatedAt" = CURRENT_TIMESTAMP
    WHERE "ubicacionOrigenId" = ANY (retirada_ids);

    UPDATE "MovimientoStock"
    SET "ubicacionId" = paysandu_id
    WHERE "ubicacionId" = ANY (retirada_ids);
  END IF;

  UPDATE "Ubicacion"
  SET
    "activo" = false,
    "deletedAt" = CURRENT_TIMESTAMP,
    "updatedAt" = CURRENT_TIMESTAMP
  WHERE nombre = 'Fray Bentos'
    AND "deletedAt" IS NULL;
END $$;
