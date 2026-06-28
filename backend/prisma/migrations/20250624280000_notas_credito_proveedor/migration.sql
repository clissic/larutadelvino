-- CreateEnum
CREATE TYPE "TipoNotaCreditoProveedor" AS ENUM ('ENVASES', 'METAS', 'MAILING');

-- CreateEnum
CREATE TYPE "EstadoNotaCreditoProveedor" AS ENUM ('BORRADOR', 'CONFIRMADA', 'APLICADA', 'CANCELADA');

-- AlterEnum
ALTER TYPE "TipoMovimientoStock" ADD VALUE 'NOTA_CREDITO_PROVEEDOR';

-- CreateTable
CREATE TABLE "NotaCreditoProveedor" (
    "id" UUID NOT NULL,
    "numero" TEXT NOT NULL,
    "proveedorId" UUID NOT NULL,
    "tipo" "TipoNotaCreditoProveedor" NOT NULL,
    "fecha" DATE NOT NULL,
    "ubicacionId" UUID,
    "estado" "EstadoNotaCreditoProveedor" NOT NULL DEFAULT 'BORRADOR',
    "subtotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "compraId" UUID,
    "observaciones" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotaCreditoProveedor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotaCreditoProveedorDetalle" (
    "id" UUID NOT NULL,
    "notaCreditoId" UUID NOT NULL,
    "productoId" UUID,
    "cantidad" DECIMAL(12,4) NOT NULL,
    "precioUnitario" DECIMAL(12,2) NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "concepto" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotaCreditoProveedorDetalle_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "NotaCreditoProveedor_numero_key" ON "NotaCreditoProveedor"("numero");

-- CreateIndex
CREATE INDEX "NotaCreditoProveedor_proveedorId_idx" ON "NotaCreditoProveedor"("proveedorId");

-- CreateIndex
CREATE INDEX "NotaCreditoProveedor_tipo_idx" ON "NotaCreditoProveedor"("tipo");

-- CreateIndex
CREATE INDEX "NotaCreditoProveedor_estado_idx" ON "NotaCreditoProveedor"("estado");

-- CreateIndex
CREATE INDEX "NotaCreditoProveedor_fecha_idx" ON "NotaCreditoProveedor"("fecha");

-- CreateIndex
CREATE INDEX "NotaCreditoProveedor_compraId_idx" ON "NotaCreditoProveedor"("compraId");

-- CreateIndex
CREATE INDEX "NotaCreditoProveedorDetalle_notaCreditoId_idx" ON "NotaCreditoProveedorDetalle"("notaCreditoId");

-- AddForeignKey
ALTER TABLE "NotaCreditoProveedor" ADD CONSTRAINT "NotaCreditoProveedor_proveedorId_fkey" FOREIGN KEY ("proveedorId") REFERENCES "Proveedor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotaCreditoProveedor" ADD CONSTRAINT "NotaCreditoProveedor_ubicacionId_fkey" FOREIGN KEY ("ubicacionId") REFERENCES "Ubicacion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotaCreditoProveedor" ADD CONSTRAINT "NotaCreditoProveedor_compraId_fkey" FOREIGN KEY ("compraId") REFERENCES "Compra"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotaCreditoProveedorDetalle" ADD CONSTRAINT "NotaCreditoProveedorDetalle_notaCreditoId_fkey" FOREIGN KEY ("notaCreditoId") REFERENCES "NotaCreditoProveedor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotaCreditoProveedorDetalle" ADD CONSTRAINT "NotaCreditoProveedorDetalle_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE SET NULL ON UPDATE CASCADE;
