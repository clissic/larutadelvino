-- Estado SOLICITADA en compras
ALTER TYPE "EstadoCompra" ADD VALUE 'SOLICITADA';

-- Motivos de diferencia en recepción
CREATE TYPE "MotivoCompraDiferencia" AS ENUM ('FALTANTE', 'ROTURA', 'SOBRANTE', 'OTRO');

CREATE TABLE "CompraDiferencia" (
    "id" UUID NOT NULL,
    "compraId" UUID NOT NULL,
    "productoId" UUID NOT NULL,
    "cantidad" DECIMAL(12,4) NOT NULL,
    "motivo" "MotivoCompraDiferencia" NOT NULL,
    "observaciones" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompraDiferencia_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CompraDiferencia_compraId_idx" ON "CompraDiferencia"("compraId");

ALTER TABLE "CompraDiferencia" ADD CONSTRAINT "CompraDiferencia_compraId_fkey" FOREIGN KEY ("compraId") REFERENCES "Compra"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CompraDiferencia" ADD CONSTRAINT "CompraDiferencia_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
