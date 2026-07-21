-- AlterTable
ALTER TABLE "AlertaDigestLog" ADD COLUMN "tipo" TEXT NOT NULL DEFAULT 'weekly';
ALTER TABLE "AlertaDigestLog" ADD COLUMN "periodoSemana" TEXT;

-- CreateIndex
CREATE INDEX "AlertaDigestLog_tipo_periodoSemana_idx" ON "AlertaDigestLog"("tipo", "periodoSemana");
