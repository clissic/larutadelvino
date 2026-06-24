UPDATE "Producto" SET "nombre" = TRIM(
  CONCAT_WS(
    ' ',
    NULLIF(TRIM("linea"), ''),
    NULLIF(TRIM("descripcion"), ''),
    CASE "presentacion"::text
      WHEN 'BOT_750ML' THEN 'Bot. 750ml'
      WHEN 'BOT_1L' THEN 'Bot. 1L'
      WHEN 'BOT_1_5L' THEN 'Bot. 1.5L'
      WHEN 'BOT_2L' THEN 'Bot. 2L'
      WHEN 'PET_3L' THEN 'PET 3L'
      WHEN 'BIB_5L' THEN 'BIB 5L'
      WHEN 'BIB_10L' THEN 'BIB 10L'
      WHEN 'TETRA_1L' THEN 'Tetra 1L'
    END
  )
);
