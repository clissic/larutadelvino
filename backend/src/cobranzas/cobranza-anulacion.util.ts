import {
  ConceptoCuentaCorriente,
  EstadoCobranza,
  EstadoPago,
  Prisma,
  ReferenciaCuentaCorriente,
  TerceroTipo,
  TipoMovimientoCuenta,
} from '../generated/prisma/client';

export async function anularCobranzaEnTransaccion(
  tx: Prisma.TransactionClient,
  cobranzaId: string,
  options?: { userId?: string; revertirCuentaCorriente?: boolean },
): Promise<void> {
  const revertirCuentaCorriente = options?.revertirCuentaCorriente ?? true;
  const userId = options?.userId;
  const cobranza = await tx.cobranza.findUniqueOrThrow({
    where: { id: cobranzaId },
    select: {
      id: true,
      estado: true,
      clienteId: true,
      montoTotal: true,
      aplicaciones: { select: { ventaId: true } },
    },
  });

  if (cobranza.estado === EstadoCobranza.ANULADA) {
    return;
  }

  await tx.cobranza.update({
    where: { id: cobranzaId },
    data: {
      estado: EstadoCobranza.ANULADA,
      ...(userId ? { updatedById: userId } : {}),
    },
  });

  if (revertirCuentaCorriente) {
    const cliente = await tx.cliente.findUniqueOrThrow({
      where: { id: cobranza.clienteId },
    });

    const nuevoSaldo =
      Number(cliente.saldoCuentaCorriente) + Number(cobranza.montoTotal);

    await tx.movimientoCuentaCorriente.create({
      data: {
        terceroTipo: TerceroTipo.CLIENTE,
        clienteId: cobranza.clienteId,
        tipoMovimiento: TipoMovimientoCuenta.DEBE,
        concepto: ConceptoCuentaCorriente.COBRANZA,
        referenciaTipo: ReferenciaCuentaCorriente.COBRANZA,
        referenciaId: cobranza.id,
        monto: cobranza.montoTotal,
        saldoResultante: nuevoSaldo,
        ...(userId ? { createdById: userId } : {}),
      },
    });

    await tx.cliente.update({
      where: { id: cobranza.clienteId },
      data: { saldoCuentaCorriente: nuevoSaldo },
    });
  }

  const ventaIds = [
    ...new Set(cobranza.aplicaciones.map((aplicacion) => aplicacion.ventaId)),
  ];

  for (const ventaId of ventaIds) {
    await actualizarEstadoPagoVentaActiva(tx, ventaId);
  }
}

export async function actualizarEstadoPagoVentaActiva(
  tx: Prisma.TransactionClient,
  ventaId: string,
): Promise<void> {
  const venta = await tx.venta.findUniqueOrThrow({
    where: { id: ventaId },
    select: {
      total: true,
      cobranzasAplicadas: {
        where: { cobranza: { estado: EstadoCobranza.ACTIVA } },
        select: { montoAplicado: true },
      },
    },
  });

  const montoPagado = venta.cobranzasAplicadas.reduce(
    (acc, aplicacion) => acc + Number(aplicacion.montoAplicado),
    0,
  );
  const total = Number(venta.total);

  let estadoPago: EstadoPago;

  if (montoPagado >= total - 0.01) {
    estadoPago = EstadoPago.PAGADO;
  } else if (montoPagado > 0) {
    estadoPago = EstadoPago.PARCIAL;
  } else {
    estadoPago = EstadoPago.PENDIENTE;
  }

  await tx.venta.update({
    where: { id: ventaId },
    data: { estadoPago },
  });
}
