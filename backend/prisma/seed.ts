import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, RolUsuario, TipoProveedor, TipoUbicacion } from '../src/generated/prisma/client';
import { CATEGORIAS_PRODUCTO } from '../src/categorias/categoria.constants';
import * as bcrypt from 'bcrypt';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL no está configurada');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const UBICACIONES_RETIRADAS = [
  'Bodega Norte',
  'Bodega Sur',
  'Depósito Central',
  'Fray Bentos',
] as const;

const UBICACIONES_SEED = [
  {
    nombre: 'Paysandú',
    tipo: TipoUbicacion.DEPOSITO,
    direccion: 'Paysandú, Uruguay',
  },
] as const;

async function migrateLegacyUbicacionesToPaysandu(): Promise<void> {
  const paysandu = await prisma.ubicacion.findFirst({
    where: { nombre: 'Paysandú', deletedAt: null },
  });

  if (!paysandu) {
    return;
  }

  const legacyUbicaciones = await prisma.ubicacion.findMany({
    where: { nombre: { in: [...UBICACIONES_RETIRADAS] } },
    select: { id: true, nombre: true },
  });

  if (legacyUbicaciones.length === 0) {
    return;
  }

  const legacyIds = legacyUbicaciones.map((ubicacion) => ubicacion.id);

  const compras = await prisma.compra.updateMany({
    where: { ubicacionDestinoId: { in: legacyIds } },
    data: { ubicacionDestinoId: paysandu.id },
  });

  const ventas = await prisma.venta.updateMany({
    where: { ubicacionOrigenId: { in: legacyIds } },
    data: { ubicacionOrigenId: paysandu.id },
  });

  const movimientos = await prisma.movimientoStock.updateMany({
    where: { ubicacionId: { in: legacyIds } },
    data: { ubicacionId: paysandu.id },
  });

  if (compras.count > 0 || ventas.count > 0 || movimientos.count > 0) {
    console.log(
      `  ✓ Datos migrados a Paysandú: ${compras.count} compra(s), ${ventas.count} venta(s), ${movimientos.count} movimiento(s) de stock`,
    );
  }
}

async function seedUbicaciones(): Promise<void> {
  for (const ubicacion of UBICACIONES_SEED) {
    const existente = await prisma.ubicacion.findFirst({
      where: { nombre: ubicacion.nombre, deletedAt: null },
    });

    if (existente) {
      console.log(`  · Ubicación ya existe: ${ubicacion.nombre}`);
      continue;
    }

    await prisma.ubicacion.create({ data: ubicacion });
    console.log(`  ✓ Ubicación creada: ${ubicacion.nombre}`);
  }

  await migrateLegacyUbicacionesToPaysandu();

  for (const nombre of UBICACIONES_RETIRADAS) {
    const legacy = await prisma.ubicacion.findFirst({
      where: { nombre, deletedAt: null },
    });

    if (legacy) {
      await prisma.ubicacion.update({
        where: { id: legacy.id },
        data: { activo: false, deletedAt: new Date() },
      });
      console.log(`  · Ubicación retirada: ${nombre}`);
    }
  }
}

async function seedAdmin(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim();
  const passwordPlano = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !passwordPlano) {
    console.log(
      '  · Usuario administrador omitido (configurar SEED_ADMIN_EMAIL y SEED_ADMIN_PASSWORD en .env)',
    );
    return;
  }

  const nombre = process.env.SEED_ADMIN_NOMBRE?.trim() || 'Admin';
  const apellido = process.env.SEED_ADMIN_APELLIDO?.trim() || 'Sistema';
  const telefono = process.env.SEED_ADMIN_TELEFONO?.trim() || null;

  const passwordHash = await bcrypt.hash(passwordPlano, 10);

  const existente = await prisma.usuario.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existente) {
    await prisma.usuario.update({
      where: { email },
      data: {
        nombre,
        apellido,
        telefono,
        rol: RolUsuario.ADMIN,
        activo: true,
        deletedAt: null,
      },
    });
  } else {
    await prisma.usuario.create({
      data: {
        email,
        password: passwordHash,
        nombre,
        apellido,
        telefono,
        rol: RolUsuario.ADMIN,
        activo: true,
      },
    });
  }

  console.log(`  ✓ Usuario administrador: ${email}`);
}

async function seedProveedor(): Promise<void> {
  const codigo = 'PROV-0001';

  const existente = await prisma.proveedor.findFirst({
    where: { codigo, deletedAt: null },
  });

  if (existente) {
    console.log(`  · Proveedor ya existe: ${existente.razonSocial}`);
    return;
  }

  await prisma.proveedor.create({
    data: {
      codigo,
      razonSocial: 'Bodega San Juan S.A.',
      tipo: TipoProveedor.BODEGA,
      contactoNombre: 'Carlos Méndez',
      telefono: '2644-123456',
      email: 'ventas@bodegasanjuan.com',
      activo: true,
    },
  });

  console.log('  ✓ Proveedor creado: Bodega San Juan S.A.');
}

async function seedCategorias(): Promise<void> {
  for (const nombre of CATEGORIAS_PRODUCTO) {
    const existente = await prisma.categoria.findFirst({
      where: { nombre, deletedAt: null },
    });

    if (existente) {
      console.log(`  · Categoría ya existe: ${nombre}`);
      continue;
    }

    await prisma.categoria.create({
      data: { nombre, activo: true },
    });
    console.log(`  ✓ Categoría creada: ${nombre}`);
  }
}

async function main(): Promise<void> {
  console.log('Iniciando seed...\n');

  console.log('Ubicaciones:');
  await seedUbicaciones();

  console.log('\nProveedor:');
  await seedProveedor();

  console.log('\nCategorías:');
  await seedCategorias();

  console.log('\nUsuario administrador:');
  await seedAdmin();

  console.log('\nSeed completado.');
}

main()
  .catch((error: unknown) => {
    console.error('Error en seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
