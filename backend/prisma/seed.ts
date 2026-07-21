import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, RolUsuario, TipoProveedor, TipoUbicacion } from '../src/generated/prisma/client';
import { CATEGORIAS_PRODUCTO } from '../src/categorias/categoria.constants';
import { TIPOS_SECUENCIA } from '../src/common/documento-secuencia.constants';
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

async function extraerMaxNumero(
  tabla: string,
  campo: string,
  prefijo: string,
): Promise<number> {
  const filas = await prisma.$queryRawUnsafe<Array<{ valor: string | null }>>(
    `SELECT MAX("${campo}") as valor FROM "${tabla}"`,
  );

  const valor = filas[0]?.valor;
  if (!valor) {
    return 0;
  }

  const match = valor.match(new RegExp(`^${prefijo}-(\\d+)$`));
  return match ? parseInt(match[1], 10) : 0;
}

async function extraerMaxNotaCredito(
  prefijo: 'NCE' | 'NCM' | 'NCML',
): Promise<number> {
  const notas = await prisma.notaCreditoProveedor.findMany({
    select: { numero: true },
  });

  let max = 0;
  for (const nota of notas) {
    const match = nota.numero.match(new RegExp(`^${prefijo}-(\\d+)$`));
    if (match) {
      max = Math.max(max, parseInt(match[1], 10));
    }
  }
  return max;
}

async function inicializarSecuenciasDesdeDatos(): Promise<void> {
  const configs: Array<{
    tipo: string;
    tabla: string;
    campo: string;
    prefijo: string;
  }> = [
    { tipo: TIPOS_SECUENCIA.VENTA, tabla: 'Venta', campo: 'numero', prefijo: 'VEN' },
    { tipo: TIPOS_SECUENCIA.COMPRA, tabla: 'Compra', campo: 'numero', prefijo: 'COM' },
    {
      tipo: TIPOS_SECUENCIA.COBRANZA,
      tabla: 'Cobranza',
      campo: 'numeroRecibo',
      prefijo: 'COB',
    },
    {
      tipo: TIPOS_SECUENCIA.PAGO_PROVEEDOR,
      tabla: 'PagoProveedor',
      campo: 'numeroRecibo',
      prefijo: 'PAG',
    },
    {
      tipo: TIPOS_SECUENCIA.TRANSFERENCIA,
      tabla: 'Transferencia',
      campo: 'numero',
      prefijo: 'TRA',
    },
    {
      tipo: TIPOS_SECUENCIA.CLIENTE,
      tabla: 'Cliente',
      campo: 'codigo',
      prefijo: 'CLI',
    },
    {
      tipo: TIPOS_SECUENCIA.PROVEEDOR,
      tabla: 'Proveedor',
      campo: 'codigo',
      prefijo: 'PROV',
    },
  ];

  for (const config of configs) {
    const max = await extraerMaxNumero(
      config.tabla,
      config.campo,
      config.prefijo,
    );
    if (max > 0) {
      await prisma.documentoSecuencia.upsert({
        where: { tipo: config.tipo },
        create: { tipo: config.tipo, ultimoNumero: max },
        update: { ultimoNumero: { set: Math.max(max, 0) } },
      });
    }
  }

  for (const tipo of ['NCE', 'NCM', 'NCML'] as const) {
    const max = await extraerMaxNotaCredito(tipo);
    if (max > 0) {
      await prisma.documentoSecuencia.upsert({
        where: { tipo },
        create: { tipo, ultimoNumero: max },
        update: { ultimoNumero: { set: max } },
      });
    }
  }

  console.log('  ✓ Secuencias de documentos inicializadas desde datos existentes');
}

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

async function seedUsuario(
  label: string,
  email: string | undefined,
  passwordPlano: string | undefined,
  rol: RolUsuario,
  nombreDefault: string,
  apellidoDefault: string,
): Promise<void> {
  if (!email || !passwordPlano) {
    console.log(
      `  · Usuario ${label} omitido (configurar variables de entorno en .env)`,
    );
    return;
  }

  const nombre = process.env[`SEED_${label}_NOMBRE`]?.trim() || nombreDefault;
  const apellido =
    process.env[`SEED_${label}_APELLIDO`]?.trim() || apellidoDefault;
  const telefono = process.env[`SEED_${label}_TELEFONO`]?.trim() || null;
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
        rol,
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
        rol,
        activo: true,
      },
    });
  }

  console.log(`  ✓ Usuario ${label.toLowerCase()}: ${email}`);
}

async function seedAdmin(): Promise<void> {
  await seedUsuario(
    'ADMIN',
    process.env.SEED_ADMIN_EMAIL?.trim(),
    process.env.SEED_ADMIN_PASSWORD,
    RolUsuario.ADMIN,
    'Admin',
    'Sistema',
  );
}

async function seedDev(): Promise<void> {
  await seedUsuario(
    'DEV',
    process.env.SEED_DEV_EMAIL?.trim(),
    process.env.SEED_DEV_PASSWORD,
    RolUsuario.DEV,
    'Dev',
    'Herramientas',
  );
}

async function seedProveedor(): Promise<void> {
  const codigo = 'PROV-0001';

  const existente = await prisma.proveedor.findFirst({
    where: { codigo },
  });

  if (existente) {
    if (existente.deletedAt !== null || !existente.activo) {
      await prisma.proveedor.update({
        where: { id: existente.id },
        data: {
          deletedAt: null,
          activo: true,
          razonSocial: 'Bodega San Juan S.A.',
          tipo: TipoProveedor.BODEGA,
          contactoNombre: 'Carlos Méndez',
          telefono: '2644-123456',
          email: 'ventas@bodegasanjuan.com',
        },
      });
      console.log(`  ✓ Proveedor restaurado: Bodega San Juan S.A.`);
      return;
    }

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

  console.log('\nUsuario desarrollador:');
  await seedDev();

  console.log('\nSecuencias de documentos:');
  await inicializarSecuenciasDesdeDatos();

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
