-- AlterTable: nuevos campos de perfil
ALTER TABLE "Usuario" ADD COLUMN "apellido" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Usuario" ADD COLUMN "telefono" TEXT;

-- Migrar enum RolUsuario: VENDEDOR→USER, DEPOSITO→ADMIN, agregar GUEST
ALTER TABLE "Usuario" ALTER COLUMN "rol" DROP DEFAULT;

ALTER TYPE "RolUsuario" RENAME TO "RolUsuario_old";

CREATE TYPE "RolUsuario" AS ENUM ('ADMIN', 'USER', 'GUEST');

ALTER TABLE "Usuario"
  ALTER COLUMN "rol" TYPE "RolUsuario"
  USING (
    CASE "rol"::text
      WHEN 'VENDEDOR' THEN 'USER'::"RolUsuario"
      WHEN 'DEPOSITO' THEN 'ADMIN'::"RolUsuario"
      WHEN 'ADMIN' THEN 'ADMIN'::"RolUsuario"
      ELSE 'USER'::"RolUsuario"
    END
  );

ALTER TABLE "Usuario" ALTER COLUMN "rol" SET DEFAULT 'USER';

DROP TYPE "RolUsuario_old";
