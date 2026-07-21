-- CreateEnum
CREATE TYPE "EstadoCobranza" AS ENUM ('ACTIVA', 'ANULADA');

-- AlterEnum
ALTER TYPE "RolUsuario" ADD VALUE 'DEV';
ALTER TYPE "TipoMovimientoStock" ADD VALUE 'TRANSFERENCIA';

-- CreateTable
CREATE TABLE "DocumentoSecuencia" (
    "tipo" TEXT NOT NULL,
    "ultimoNumero" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "DocumentoSecuencia_pkey" PRIMARY KEY ("tipo")
);

-- AlterTable Cobranza
ALTER TABLE "Cobranza" ADD COLUMN "estado" "EstadoCobranza" NOT NULL DEFAULT 'ACTIVA';
ALTER TABLE "Cobranza" ADD COLUMN "createdById" UUID;
ALTER TABLE "Cobranza" ADD COLUMN "updatedById" UUID;

-- AlterTable audit columns (nullable)
ALTER TABLE "Venta" ADD COLUMN "createdById" UUID;
ALTER TABLE "Venta" ADD COLUMN "updatedById" UUID;
ALTER TABLE "Compra" ADD COLUMN "createdById" UUID;
ALTER TABLE "Compra" ADD COLUMN "updatedById" UUID;
ALTER TABLE "Cliente" ADD COLUMN "createdById" UUID;
ALTER TABLE "Cliente" ADD COLUMN "updatedById" UUID;
ALTER TABLE "Proveedor" ADD COLUMN "createdById" UUID;
ALTER TABLE "Proveedor" ADD COLUMN "updatedById" UUID;
ALTER TABLE "Producto" ADD COLUMN "createdById" UUID;
ALTER TABLE "Producto" ADD COLUMN "updatedById" UUID;
ALTER TABLE "PagoProveedor" ADD COLUMN "createdById" UUID;
ALTER TABLE "PagoProveedor" ADD COLUMN "updatedById" UUID;
ALTER TABLE "NotaCreditoProveedor" ADD COLUMN "createdById" UUID;
ALTER TABLE "NotaCreditoProveedor" ADD COLUMN "updatedById" UUID;
ALTER TABLE "Transferencia" ADD COLUMN "createdById" UUID;
ALTER TABLE "Transferencia" ADD COLUMN "updatedById" UUID;
ALTER TABLE "MovimientoStock" ADD COLUMN "createdById" UUID;
ALTER TABLE "MovimientoCuentaCorriente" ADD COLUMN "createdById" UUID;

-- AddForeignKey (audit relations)
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Venta" ADD CONSTRAINT "Venta_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Compra" ADD CONSTRAINT "Compra_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Compra" ADD CONSTRAINT "Compra_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Cobranza" ADD CONSTRAINT "Cobranza_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Cobranza" ADD CONSTRAINT "Cobranza_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Cliente" ADD CONSTRAINT "Cliente_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Cliente" ADD CONSTRAINT "Cliente_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Proveedor" ADD CONSTRAINT "Proveedor_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Proveedor" ADD CONSTRAINT "Proveedor_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PagoProveedor" ADD CONSTRAINT "PagoProveedor_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PagoProveedor" ADD CONSTRAINT "PagoProveedor_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "NotaCreditoProveedor" ADD CONSTRAINT "NotaCreditoCreatedBy_fkey" FOREIGN KEY ("createdById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "NotaCreditoProveedor" ADD CONSTRAINT "NotaCreditoUpdatedBy_fkey" FOREIGN KEY ("updatedById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Transferencia" ADD CONSTRAINT "Transferencia_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Transferencia" ADD CONSTRAINT "Transferencia_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MovimientoStock" ADD CONSTRAINT "MovimientoStock_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MovimientoCuentaCorriente" ADD CONSTRAINT "MovimientoCuentaCorriente_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
