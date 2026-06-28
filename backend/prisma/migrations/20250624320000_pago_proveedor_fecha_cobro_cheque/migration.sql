-- AlterTable
ALTER TABLE "PagoProveedor" ADD COLUMN "fechaCobroCheque" DATE;

-- CreateIndex
CREATE INDEX "PagoProveedor_fechaCobroCheque_idx" ON "PagoProveedor"("fechaCobroCheque");
