import { BadRequestException } from '@nestjs/common';
import {
  Prisma,
  ReferenciaCuentaCorriente,
  TipoMovimientoStock,
} from '../generated/prisma/client';

export const MODULOS_RESET = [
  'compras',
  'ventas',
  'cobranzas',
  'stock',
  'notas-credito',
  'caja',
  'clientes',
  'proveedores',
  'productos',
] as const;

export type ModuloReset = (typeof MODULOS_RESET)[number];

export type ResetResult = Record<string, number>;

export async function resetCompras(
  tx: Prisma.TransactionClient,
): Promise<ResetResult> {
  const pagoProveedorAplicacion = (
    await tx.pagoProveedorAplicacion.deleteMany()
  ).count;
  const movimientoCuentaCorriente = (
    await tx.movimientoCuentaCorriente.deleteMany({
      where: { referenciaTipo: ReferenciaCuentaCorriente.COMPRA },
    })
  ).count;
  const movimientoStock = (
    await tx.movimientoStock.deleteMany({
      where: { tipo: TipoMovimientoStock.COMPRA },
    })
  ).count;
  const compraDetalle = (await tx.compraDetalle.deleteMany()).count;
  const compraDiferencia = (await tx.compraDiferencia.deleteMany()).count;
  const compra = (await tx.compra.deleteMany()).count;

  return {
    pagoProveedorAplicacion,
    movimientoCuentaCorriente,
    movimientoStock,
    compraDetalle,
    compraDiferencia,
    compra,
  };
}

export async function resetVentas(
  tx: Prisma.TransactionClient,
): Promise<ResetResult> {
  const cobranzaAplicacion = (await tx.cobranzaAplicacion.deleteMany()).count;
  const cobranza = (await tx.cobranza.deleteMany()).count;
  const movimientoCuentaCorriente = (
    await tx.movimientoCuentaCorriente.deleteMany({
      where: {
        referenciaTipo: {
          in: [
            ReferenciaCuentaCorriente.VENTA,
            ReferenciaCuentaCorriente.COBRANZA,
          ],
        },
      },
    })
  ).count;
  const movimientoStock = (
    await tx.movimientoStock.deleteMany({
      where: { tipo: TipoMovimientoStock.VENTA },
    })
  ).count;
  const clientesReset = (
    await tx.cliente.updateMany({
      data: { saldoCuentaCorriente: 0 },
    })
  ).count;
  const ventaDetalle = (await tx.ventaDetalle.deleteMany()).count;
  const venta = (await tx.venta.deleteMany()).count;

  return {
    cobranzaAplicacion,
    cobranza,
    movimientoCuentaCorriente,
    movimientoStock,
    clientesReset,
    ventaDetalle,
    venta,
  };
}

export async function resetCobranzas(
  tx: Prisma.TransactionClient,
): Promise<ResetResult> {
  const cobranzaAplicacion = (await tx.cobranzaAplicacion.deleteMany()).count;
  const cobranza = (await tx.cobranza.deleteMany()).count;

  return { cobranzaAplicacion, cobranza };
}

export async function resetStock(
  tx: Prisma.TransactionClient,
): Promise<ResetResult> {
  const movimientoStock = (await tx.movimientoStock.deleteMany()).count;
  const transferenciaDetalle = (
    await tx.transferenciaDetalle.deleteMany()
  ).count;
  const transferencia = (await tx.transferencia.deleteMany()).count;

  return { movimientoStock, transferenciaDetalle, transferencia };
}

export async function resetNotasCredito(
  tx: Prisma.TransactionClient,
): Promise<ResetResult> {
  const notaCreditoProveedorDetalle = (
    await tx.notaCreditoProveedorDetalle.deleteMany()
  ).count;
  const notaCreditoProveedor = (
    await tx.notaCreditoProveedor.deleteMany()
  ).count;

  return { notaCreditoProveedorDetalle, notaCreditoProveedor };
}

export async function resetCaja(
  tx: Prisma.TransactionClient,
): Promise<ResetResult> {
  const repartoGananciaLinea = (
    await tx.repartoGananciaLinea.deleteMany()
  ).count;
  const resumenMensual = (await tx.resumenMensual.deleteMany()).count;
  const pagoProveedorAplicacion = (
    await tx.pagoProveedorAplicacion.deleteMany()
  ).count;
  const pagoProveedor = (await tx.pagoProveedor.deleteMany()).count;

  return {
    repartoGananciaLinea,
    resumenMensual,
    pagoProveedorAplicacion,
    pagoProveedor,
  };
}

export async function resetClientes(
  tx: Prisma.TransactionClient,
): Promise<ResetResult> {
  const movimientoCuentaCorriente = (
    await tx.movimientoCuentaCorriente.deleteMany({
      where: { clienteId: { not: null } },
    })
  ).count;
  const clientesReset = (
    await tx.cliente.updateMany({
      data: { saldoCuentaCorriente: 0 },
    })
  ).count;

  return { movimientoCuentaCorriente, clientesReset };
}

export async function resetProveedores(
  tx: Prisma.TransactionClient,
): Promise<ResetResult> {
  const movimientoCuentaCorriente = (
    await tx.movimientoCuentaCorriente.deleteMany({
      where: { proveedorId: { not: null } },
    })
  ).count;
  const proveedoresReset = (
    await tx.proveedor.updateMany({
      data: { saldoCuentaCorriente: 0, credito: 0 },
    })
  ).count;

  return { movimientoCuentaCorriente, proveedoresReset };
}

export async function resetProductos(
  tx: Prisma.TransactionClient,
): Promise<ResetResult> {
  const [
    compraDetalle,
    ventaDetalle,
    movimientoStock,
    transferenciaDetalle,
    notaCreditoDetalle,
  ] = await Promise.all([
    tx.compraDetalle.count(),
    tx.ventaDetalle.count(),
    tx.movimientoStock.count(),
    tx.transferenciaDetalle.count(),
    tx.notaCreditoProveedorDetalle.count(),
  ]);

  if (
    compraDetalle > 0 ||
    ventaDetalle > 0 ||
    movimientoStock > 0 ||
    transferenciaDetalle > 0 ||
    notaCreditoDetalle > 0
  ) {
    throw new BadRequestException(
      'No se pueden eliminar productos mientras existan compras, ventas, stock o notas de crédito. Resetee esos módulos primero.',
    );
  }

  const presentacion = (await tx.presentacion.deleteMany()).count;
  const producto = (await tx.producto.deleteMany()).count;

  return { presentacion, producto };
}

const RESET_HANDLERS: Record<
  ModuloReset,
  (tx: Prisma.TransactionClient) => Promise<ResetResult>
> = {
  compras: resetCompras,
  ventas: resetVentas,
  cobranzas: resetCobranzas,
  stock: resetStock,
  'notas-credito': resetNotasCredito,
  caja: resetCaja,
  clientes: resetClientes,
  proveedores: resetProveedores,
  productos: resetProductos,
};

export const ORDEN_RESET_MODULOS: ModuloReset[] = [
  'cobranzas',
  'caja',
  'ventas',
  'compras',
  'notas-credito',
  'stock',
  'clientes',
  'proveedores',
  'productos',
];

export function normalizeModulos(modulos: string[]): ModuloReset[] {
  const invalidos = modulos.filter(
    (modulo) => !MODULOS_RESET.includes(modulo as ModuloReset),
  );

  if (invalidos.length > 0) {
    throw new BadRequestException(
      `Módulos inválidos: ${invalidos.join(', ')}. Válidos: ${MODULOS_RESET.join(', ')}`,
    );
  }

  const unicos = [...new Set(modulos)] as ModuloReset[];

  return ORDEN_RESET_MODULOS.filter((modulo) => unicos.includes(modulo));
}

export async function ejecutarResetModulos(
  tx: Prisma.TransactionClient,
  modulos: ModuloReset[],
): Promise<ResetResult> {
  const resultado: ResetResult = {};

  for (const modulo of modulos) {
    const counts = await RESET_HANDLERS[modulo](tx);
    for (const [clave, valor] of Object.entries(counts)) {
      resultado[`${modulo}.${clave}`] = valor;
    }
  }

  return resultado;
}

export async function resetTransaccionalCompleto(
  tx: Prisma.TransactionClient,
): Promise<ResetResult> {
  return ejecutarResetModulos(tx, [...ORDEN_RESET_MODULOS]);
}
