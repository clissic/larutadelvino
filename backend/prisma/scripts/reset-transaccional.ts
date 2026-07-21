import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import { resetTransaccionalCompleto } from '../../src/dev/dev-reset.operations';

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

  const deleted = await prisma.$transaction(async (tx) =>
    resetTransaccionalCompleto(tx),
  );

  console.log('Filas afectadas:');
  for (const [clave, valor] of Object.entries(deleted)) {
    console.log(`  · ${clave}: ${valor}`);
  }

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
