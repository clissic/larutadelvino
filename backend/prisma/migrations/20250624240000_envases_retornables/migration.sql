-- CreateEnum
CREATE TYPE "TipoLineaDetalle" AS ENUM ('MERCADERIA', 'ENVASE_ENTREGADO', 'ENVASE_RECIBIDO');

-- AlterTable
ALTER TABLE "Producto" ADD COLUMN "precioDeposito" DECIMAL(12,2);

-- AlterTable
ALTER TABLE "CompraDetalle" ADD COLUMN "tipoLinea" "TipoLineaDetalle" NOT NULL DEFAULT 'MERCADERIA';

-- AlterTable
ALTER TABLE "VentaDetalle" ADD COLUMN "tipoLinea" "TipoLineaDetalle" NOT NULL DEFAULT 'MERCADERIA';
