-- AlterTable
ALTER TABLE "Cobranza" ADD COLUMN "fechaCobroCheque" DATE;

-- CreateIndex
CREATE INDEX "Cobranza_fechaCobroCheque_idx" ON "Cobranza"("fechaCobroCheque");
