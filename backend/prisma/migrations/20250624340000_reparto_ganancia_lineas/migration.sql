-- DropTable
DROP TABLE IF EXISTS "ConfiguracionRepartoGanancias";

-- CreateEnum
CREATE TYPE "RepartoDestino" AS ENUM ('EMPRESA', 'VENDEDOR', 'PROPIETARIO');

-- CreateEnum
CREATE TYPE "RepartoModoLinea" AS ENUM ('PORCENTAJE', 'MONTO_FIJO');

-- CreateTable
CREATE TABLE "RepartoGananciaLinea" (
    "id" UUID NOT NULL,
    "anio" INTEGER NOT NULL,
    "semana" INTEGER NOT NULL,
    "destino" "RepartoDestino" NOT NULL,
    "modo" "RepartoModoLinea" NOT NULL,
    "valor" DECIMAL(12,2) NOT NULL,
    "monto" DECIMAL(12,2) NOT NULL,
    "observaciones" TEXT,
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RepartoGananciaLinea_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RepartoGananciaLinea_anio_semana_idx" ON "RepartoGananciaLinea"("anio", "semana");

-- CreateIndex
CREATE INDEX "RepartoGananciaLinea_anio_semana_destino_idx" ON "RepartoGananciaLinea"("anio", "semana", "destino");

-- AddForeignKey
ALTER TABLE "RepartoGananciaLinea" ADD CONSTRAINT "RepartoGananciaLinea_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
