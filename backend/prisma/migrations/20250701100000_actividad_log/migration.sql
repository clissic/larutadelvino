-- CreateEnum
CREATE TYPE "AccionActividad" AS ENUM ('LOGIN', 'LOGOUT', 'CREAR', 'MODIFICAR', 'ELIMINAR', 'CONFIRMAR', 'ANULAR', 'CANCELAR', 'SOLICITAR', 'RECIBIR', 'REGISTRAR_PAGO', 'REGISTRAR_COBRO', 'RESET_SISTEMA');

-- CreateEnum
CREATE TYPE "EntidadActividad" AS ENUM ('SISTEMA', 'USUARIO', 'CLIENTE', 'PROVEEDOR', 'PRODUCTO', 'COMPRA', 'VENTA', 'COBRANZA', 'PAGO_PROVEEDOR', 'NOTA_CREDITO', 'TRANSFERENCIA', 'MOVIMIENTO_STOCK', 'REPARTO_GANANCIA');

-- CreateTable
CREATE TABLE "ActividadLog" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usuarioId" UUID,
    "usuarioNombre" TEXT NOT NULL,
    "accion" "AccionActividad" NOT NULL,
    "entidad" "EntidadActividad" NOT NULL,
    "entidadId" UUID,
    "referencia" TEXT,
    "detalle" TEXT,

    CONSTRAINT "ActividadLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ActividadLog_createdAt_idx" ON "ActividadLog"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "ActividadLog_usuarioId_idx" ON "ActividadLog"("usuarioId");

-- CreateIndex
CREATE INDEX "ActividadLog_entidad_idx" ON "ActividadLog"("entidad");

-- CreateIndex
CREATE INDEX "ActividadLog_accion_idx" ON "ActividadLog"("accion");

-- AddForeignKey
ALTER TABLE "ActividadLog" ADD CONSTRAINT "ActividadLog_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
