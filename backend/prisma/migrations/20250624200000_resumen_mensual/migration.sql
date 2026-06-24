-- CreateTable
CREATE TABLE "ResumenMensual" (
    "id" UUID NOT NULL,
    "mes" INTEGER NOT NULL,
    "anio" INTEGER NOT NULL,
    "ventasTotal" DECIMAL(12,2) NOT NULL,
    "gananciaBruta" DECIMAL(12,2) NOT NULL,
    "cuentasPorCobrar" DECIMAL(12,2) NOT NULL,
    "cerradoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResumenMensual_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ResumenMensual_mes_anio_key" ON "ResumenMensual"("mes", "anio");

-- CreateIndex
CREATE INDEX "ResumenMensual_anio_mes_idx" ON "ResumenMensual"("anio", "mes");
