import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL no está configurada');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const confirmed = process.argv.includes('--confirm');

async function main(): Promise<void> {
  if (!confirmed) {
    console.log(
      '⚠️  Este script borra compras, ventas, stock, cobranzas, pagos, NC, caja y movimientos de cuenta corriente.',
    );
    console.log(
      '   Se conservan productos, clientes, proveedores, usuarios, categorías y ubicaciones.',
    );
    console.log('');
    console.log('   Para ejecutar: npm run prisma:reset-transaccional');
    console.log('   (equivale a: tsx prisma/scripts/reset-transaccional.ts --confirm)');
    return;
  }

  console.log('Iniciando reset de datos transaccionales...\n');

  const deleted = await prisma.$transaction(async (tx) => {
    const counts = {
      cobranzaAplicacion: (
        await tx.cobranzaAplicacion.deleteMany()
      ).count,
      cobranza: (await tx.cobranza.deleteMany()).count,
      pagoProveedorAplicacion: (
        await tx.pagoProveedorAplicacion.deleteMany()
      ).count,
      pagoProveedor: (await tx.pagoProveedor.deleteMany()).count,
      repartoGananciaLinea: (
        await tx.repartoGananciaLinea.deleteMany()
      ).count,
      movimientoCuentaCorriente: (
        await tx.movimientoCuentaCorriente.deleteMany()
      ).count,
      movimientoStock: (await tx.movimientoStock.deleteMany()).count,
      transferenciaDetalle: (
        await tx.transferenciaDetalle.deleteMany()
      ).count,
      transferencia: (await tx.transferencia.deleteMany()).count,
      notaCreditoProveedorDetalle: (
        await tx.notaCreditoProveedorDetalle.deleteMany()
      ).count,
      notaCreditoProveedor: (
        await tx.notaCreditoProveedor.deleteMany()
      ).count,
      compraDetalle: (await tx.compraDetalle.deleteMany()).count,
      compraDiferencia: (await tx.compraDiferencia.deleteMany()).count,
      compra: (await tx.compra.deleteMany()).count,
      ventaDetalle: (await tx.ventaDetalle.deleteMany()).count,
      venta: (await tx.venta.deleteMany()).count,
      resumenMensual: (await tx.resumenMensual.deleteMany()).count,
    };

    const clientesReset = (
      await tx.cliente.updateMany({
        data: { saldoCuentaCorriente: 0 },
      })
    ).count;

    const proveedoresReset = (
      await tx.proveedor.updateMany({
        data: { saldoCuentaCorriente: 0, credito: 0 },
      })
    ).count;

    return { ...counts, clientesReset, proveedoresReset };
  });

  console.log('Filas eliminadas:');
  console.log(`  · CobranzaAplicacion:           ${deleted.cobranzaAplicacion}`);
  console.log(`  · Cobranza:                     ${deleted.cobranza}`);
  console.log(`  · PagoProveedorAplicacion:      ${deleted.pagoProveedorAplicacion}`);
  console.log(`  · PagoProveedor:                ${deleted.pagoProveedor}`);
  console.log(`  · RepartoGananciaLinea:         ${deleted.repartoGananciaLinea}`);
  console.log(`  · MovimientoCuentaCorriente:     ${deleted.movimientoCuentaCorriente}`);
  console.log(`  · MovimientoStock:              ${deleted.movimientoStock}`);
  console.log(`  · TransferenciaDetalle:         ${deleted.transferenciaDetalle}`);
  console.log(`  · Transferencia:                ${deleted.transferencia}`);
  console.log(`  · NotaCreditoProveedorDetalle:  ${deleted.notaCreditoProveedorDetalle}`);
  console.log(`  · NotaCreditoProveedor:         ${deleted.notaCreditoProveedor}`);
  console.log(`  · CompraDetalle:                ${deleted.compraDetalle}`);
  console.log(`  · CompraDiferencia:             ${deleted.compraDiferencia}`);
  console.log(`  · Compra:                       ${deleted.compra}`);
  console.log(`  · VentaDetalle:                 ${deleted.ventaDetalle}`);
  console.log(`  · Venta:                        ${deleted.venta}`);
  console.log(`  · ResumenMensual:               ${deleted.resumenMensual}`);

  console.log('\nSaldos reseteados:');
  console.log(`  · Clientes (saldo CC → 0):      ${deleted.clientesReset}`);
  console.log(`  · Proveedores (saldo + crédito): ${deleted.proveedoresReset}`);

  const [productos, clientes, proveedores, usuarios, movStock] =
    await Promise.all([
      prisma.producto.count({ where: { deletedAt: null } }),
      prisma.cliente.count({ where: { deletedAt: null } }),
      prisma.proveedor.count({ where: { deletedAt: null } }),
      prisma.usuario.count({ where: { deletedAt: null } }),
      prisma.movimientoStock.count(),
    ]);

  console.log('\nConservado:');
  console.log(`  · Productos activos: ${productos}`);
  console.log(`  · Clientes activos:  ${clientes}`);
  console.log(`  · Proveedores:       ${proveedores}`);
  console.log(`  · Usuarios:          ${usuarios}`);
  console.log(`  · Movimientos stock: ${movStock} (debe ser 0)`);

  console.log('\n✓ Reset completado.');
}

main()
  .catch((error: unknown) => {
    console.error('Error en reset transaccional:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
