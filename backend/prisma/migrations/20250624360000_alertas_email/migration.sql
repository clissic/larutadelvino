-- CreateTable
CREATE TABLE "AlertaDigestLog" (
    "id" UUID NOT NULL,
    "enviadoAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "destinatarios" TEXT NOT NULL,
    "eventosCount" INTEGER NOT NULL,
    "exito" BOOLEAN NOT NULL,
    "error" TEXT,

    CONSTRAINT "AlertaDigestLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlertaEvento" (
    "id" UUID NOT NULL,
    "tipo" TEXT NOT NULL,
    "referenciaId" TEXT,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "digestId" UUID,

    CONSTRAINT "AlertaEvento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AlertaEvento_createdAt_idx" ON "AlertaEvento"("createdAt");

-- CreateIndex
CREATE INDEX "AlertaEvento_digestId_idx" ON "AlertaEvento"("digestId");

-- AddForeignKey
ALTER TABLE "AlertaEvento" ADD CONSTRAINT "AlertaEvento_digestId_fkey" FOREIGN KEY ("digestId") REFERENCES "AlertaDigestLog"("id") ON DELETE SET NULL ON UPDATE CASCADE;
