import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, RolUsuario, TipoUbicacion } from '../src/generated/prisma/client';
import * as bcrypt from 'bcrypt';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL no está configurada');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const UBICACIONES_SEED = [
  {
    nombre: 'Bodega Norte',
    tipo: TipoUbicacion.BODEGA,
    direccion: 'Ruta 40 km 12',
  },
  {
    nombre: 'Bodega Sur',
    tipo: TipoUbicacion.BODEGA,
    direccion: 'Av. San Martín 450',
  },
  {
    nombre: 'Depósito Central',
    tipo: TipoUbicacion.DEPOSITO,
    direccion: 'Parque Industrial Lote 8',
  },
] as const;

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
}

async function seedAdmin(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@larutadelvino.com';
  const passwordPlano =
    process.env.SEED_ADMIN_PASSWORD ?? 'Admin123!';
  const nombre = process.env.SEED_ADMIN_NOMBRE ?? 'Administrador';

  const passwordHash = await bcrypt.hash(passwordPlano, 10);

  await prisma.usuario.upsert({
    where: { email },
    update: {
      nombre,
      rol: RolUsuario.ADMIN,
      activo: true,
      deletedAt: null,
    },
    create: {
      email,
      password: passwordHash,
      nombre,
      rol: RolUsuario.ADMIN,
      activo: true,
    },
  });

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
      contactoNombre: 'Carlos Méndez',
      telefono: '2644-123456',
      email: 'ventas@bodegasanjuan.com',
      activo: true,
    },
  });

  console.log('  ✓ Proveedor creado: Bodega San Juan S.A.');
}

async function main(): Promise<void> {
  console.log('Iniciando seed...\n');

  console.log('Ubicaciones:');
  await seedUbicaciones();

  console.log('\nProveedor:');
  await seedProveedor();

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
