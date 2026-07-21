import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AccionActividad,
  ConceptoCuentaCorriente,
  EntidadActividad,
  EstadoCobranza,
  EstadoPago,
  EstadoVenta,
  FormaPagoVenta,
  MedioPago,
  Prisma,
  ReferenciaCuentaCorriente,
  TerceroTipo,
  TipoLineaDetalle,
  TipoMovimientoCuenta,
  TipoMovimientoStock,
} from '../generated/prisma/client';
import { ActividadLogService } from '../common/actividad-log.service';
import { PrismaService } from '../prisma/prisma.service';
import { cobranzaSelect, mapCobranza } from '../cobranzas/cobranzas.mapper';
import { anularCobranzaEnTransaccion } from '../cobranzas/cobranza-anulacion.util';
import { AlertChequeService } from '../notifications/alert-cheque.service';
import { AlertInstantService } from '../notifications/alert-instant.service';
import { buildCobranzaAlertPayload } from '../notifications/cobranza-email.util';
import { StockAlertService } from '../notifications/stock-alert.service';
import { buildVentaAlertPayload } from '../notifications/venta-email.util';
import { ALERTA_TIPOS, type AlertaPayload } from '../notifications/notifications.types';
import {
  calcularTotalesDocumento,
  cantidadMovimientoVenta,
} from '../common/detalle-linea.utils';
import { validateDetallesVenta } from '../common/detalle-linea.validation';
import { withAudit, withUpdatedBy } from '../common/audit.utils';
import {
  DocumentoSecuenciaService,
} from '../common/documento-secuencia.service';
import { TIPOS_SECUENCIA } from '../common/documento-secuencia.constants';
import {
  ConfirmarVentaDto,
  CreateVentaDto,
  UpdateVentaDto,
  VentaDetalleDto,
} from './dto/venta.dto';
import { CreditoExcedidoException } from './credito-excedido.exception';
import { lineasStockAnulacionVenta } from './venta-anulacion.util';
import { mapVenta, ventaSelect } from './ventas.mapper';

@Injectable()
export class VentasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly actividadLog: ActividadLogService,
    private readonly configService: ConfigService,
    private readonly alertInstantService: AlertInstantService,
    private readonly stockAlertService: StockAlertService,
    private readonly alertChequeService: AlertChequeService,
    private readonly documentoSecuenciaService: DocumentoSecuenciaService,
  ) {}

  async findAll() {
    const ventas = await this.prisma.venta.findMany({
      select: ventaSelect,
      orderBy: [{ fecha: 'desc' }, { createdAt: 'desc' }],
    });

    return ventas.map(mapVenta);
  }

  async findOne(id: string) {
    const venta = await this.prisma.venta.findUnique({
      where: { id },
      select: ventaSelect,
    });

    if (!venta) {
      throw new NotFoundException(`Venta ${id} no encontrada`);
    }

    return mapVenta(venta);
  }

  async create(dto: CreateVentaDto, userId?: string) {
    this.validateFormaPago(dto.formaPago, dto.medioPago);
    await this.ensureCliente(dto.clienteId);
    await this.ensureUbicacion(dto.ubicacionOrigenId);
    await this.ensureProductos(dto.detalles);

    const totales = this.calcularTotales(
      dto.detalles,
      dto.descuento ?? 0,
      dto.descuentoPorcentaje ?? 0,
    );
    const numero = await this.documentoSecuenciaService.siguienteNumero(
      TIPOS_SECUENCIA.VENTA,
    );

    const venta = await this.prisma.venta.create({
      data: {
        numero,
        clienteId: dto.clienteId,
        ubicacionOrigenId: dto.ubicacionOrigenId,
        fecha: new Date(dto.fecha),
        fechaEntrega: dto.fechaEntrega ? new Date(dto.fechaEntrega) : null,
        estado: EstadoVenta.BORRADOR,
        formaPago: dto.formaPago,
        medioPago:
          dto.formaPago === FormaPagoVenta.CONTADO ? dto.medioPago : null,
        subtotal: totales.subtotal,
        descuento: totales.descuento,
        descuentoPorcentaje: totales.descuentoPorcentaje,
        total: totales.total,
        observaciones: dto.observaciones?.trim() || null,
        ...withAudit(userId),
        detalles: {
          create: totales.lineas,
        },
      },
      select: ventaSelect,
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.CREAR,
      entidad: EntidadActividad.VENTA,
      entidadId: venta.id,
      referencia: venta.numero,
      detalle: `Venta creada ${venta.numero} por ${Number(venta.total).toFixed(2)}`,
    });

    return mapVenta(venta);
  }

  async update(id: string, dto: UpdateVentaDto, userId?: string) {
    const venta = await this.findOne(id);

    if (venta.estado !== EstadoVenta.BORRADOR) {
      throw new ConflictException('Solo se pueden editar ventas en borrador');
    }

    const formaPago = dto.formaPago ?? venta.formaPago;
    const medioPago =
      dto.medioPago !== undefined ? dto.medioPago : venta.medioPago;

    if (formaPago) {
      this.validateFormaPago(formaPago, medioPago ?? undefined);
    }

    if (dto.clienteId) {
      await this.ensureCliente(dto.clienteId);
    }

    if (dto.ubicacionOrigenId) {
      await this.ensureUbicacion(dto.ubicacionOrigenId);
    }

    if (dto.detalles) {
      await this.ensureProductos(dto.detalles);
    }

    const descuento = dto.descuento ?? venta.descuento;
    const descuentoPorcentaje =
      dto.descuentoPorcentaje ?? venta.descuentoPorcentaje;
    const detalles =
      dto.detalles ??
      venta.detalles.map((d) => ({
        productoId: d.productoId,
        cantidad: d.cantidad,
        precioUnitario: d.precioUnitario,
        tipoLinea: d.tipoLinea,
      }));

    const totales = this.calcularTotales(
      detalles,
      descuento,
      descuentoPorcentaje,
    );

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.detalles) {
        await tx.ventaDetalle.deleteMany({ where: { ventaId: id } });
      }

      return tx.venta.update({
        where: { id },
        data: {
          clienteId: dto.clienteId,
          ubicacionOrigenId: dto.ubicacionOrigenId,
          fecha: dto.fecha ? new Date(dto.fecha) : undefined,
          fechaEntrega:
            dto.fechaEntrega !== undefined
              ? dto.fechaEntrega
                ? new Date(dto.fechaEntrega)
                : null
              : undefined,
          formaPago: dto.formaPago,
          medioPago:
            formaPago === FormaPagoVenta.CONTADO ? medioPago : null,
          subtotal: totales.subtotal,
          descuento: totales.descuento,
          descuentoPorcentaje: totales.descuentoPorcentaje,
          total: totales.total,
          observaciones:
            dto.observaciones !== undefined
              ? dto.observaciones?.trim() || null
              : undefined,
          ...withUpdatedBy(userId),
          ...(dto.detalles
            ? { detalles: { create: totales.lineas } }
            : {}),
        },
        select: ventaSelect,
      });
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.MODIFICAR,
      entidad: EntidadActividad.VENTA,
      entidadId: updated.id,
      referencia: updated.numero,
      detalle: `Venta actualizada ${updated.numero} por ${Number(updated.total).toFixed(2)}`,
    });

    return mapVenta(updated);
  }

  async confirmar(
    id: string,
    dto: ConfirmarVentaDto = {},
    userId?: string,
    confirmarCreditoHeader?: boolean,
  ) {
    const venta = await this.findOne(id);

    if (venta.estado !== EstadoVenta.BORRADOR) {
      throw new ConflictException('La venta ya fue confirmada o cancelada');
    }

    if (venta.detalles.length === 0) {
      throw new BadRequestException('La venta debe tener al menos un producto');
    }

    const formaPago = dto.formaPago ?? venta.formaPago;
    const medioPago = dto.medioPago ?? venta.medioPago ?? undefined;

    if (!formaPago) {
      throw new BadRequestException('Debe indicar la forma de pago');
    }

    this.validateFormaPago(formaPago, medioPago);

    await this.ensureStockDisponible(
      venta.ubicacionOrigenId,
      venta.detalles
        .filter((d) => d.tipoLinea === TipoLineaDetalle.MERCADERIA)
        .map((d) => ({
          productoId: d.productoId,
          cantidad: d.cantidad,
          productoNombre: d.productoNombre,
        })),
    );

    const omitirValidacionCredito =
      confirmarCreditoHeader === true || dto.confirmarExcesoCredito === true;

    if (
      formaPago === FormaPagoVenta.CUENTA_CORRIENTE &&
      !omitirValidacionCredito
    ) {
      const cliente = await this.prisma.cliente.findUniqueOrThrow({
        where: { id: venta.clienteId },
        select: { saldoCuentaCorriente: true, limiteCredito: true },
      });

      if (cliente.limiteCredito !== null) {
        const saldoActual = Number(cliente.saldoCuentaCorriente);
        const nuevoSaldo = saldoActual + venta.total;
        const limite = Number(cliente.limiteCredito);

        if (nuevoSaldo > limite) {
          throw new CreditoExcedidoException({
            limite,
            saldoActual,
            nuevoSaldo,
            exceso: nuevoSaldo - limite,
          });
        }
      }
    }

    const fechaCobroCheque =
      formaPago === FormaPagoVenta.CONTADO &&
      medioPago === MedioPago.CHEQUE &&
      dto.fechaCobroCheque
        ? new Date(dto.fechaCobroCheque)
        : null;

    const resultado = await this.prisma.$transaction(async (tx) => {
      let cobranzaId: string | null = null;

      const ventaDb = await tx.venta.update({
        where: { id },
        data: {
          estado: EstadoVenta.CONFIRMADA,
          formaPago,
          medioPago:
            formaPago === FormaPagoVenta.CONTADO ? medioPago : null,
          estadoPago:
            formaPago === FormaPagoVenta.CONTADO
              ? EstadoPago.PAGADO
              : EstadoPago.PENDIENTE,
          ...withUpdatedBy(userId),
        },
        select: ventaSelect,
      });

      for (const detalle of ventaDb.detalles) {
        const factor = cantidadMovimientoVenta(detalle.tipoLinea);

        if (factor !== null) {
          const cantidadMovimiento =
            factor === -1
              ? detalle.cantidad.mul(-1)
              : detalle.cantidad;

          await tx.movimientoStock.create({
            data: {
              productoId: detalle.productoId,
              ubicacionId: ventaDb.ubicacionOrigenId,
              tipo: TipoMovimientoStock.VENTA,
              cantidad: cantidadMovimiento,
              referenciaId: ventaDb.id,
              motivo: `Venta ${ventaDb.numero}`,
              fecha: new Date(),
              ...(userId ? { createdById: userId } : {}),
            },
          });
        }

        if (
          detalle.tipoLinea === TipoLineaDetalle.MERCADERIA ||
          detalle.tipoLinea === TipoLineaDetalle.ENVASE_VENDIDO
        ) {
          const productoDb = await tx.producto.findUnique({
            where: { id: detalle.productoId },
            select: { precioVenta: true },
          });

          if (
            productoDb &&
            Number(detalle.precioUnitario) <= Number(productoDb.precioVenta)
          ) {
            await tx.producto.update({
              where: { id: detalle.productoId },
              data: { precioVenta: detalle.precioUnitario },
            });
          }
        }
      }

      if (formaPago === FormaPagoVenta.CUENTA_CORRIENTE) {
        const cliente = await tx.cliente.findUniqueOrThrow({
          where: { id: ventaDb.clienteId },
        });

        const nuevoSaldo =
          Number(cliente.saldoCuentaCorriente) + Number(ventaDb.total);

        await tx.movimientoCuentaCorriente.create({
          data: {
            terceroTipo: TerceroTipo.CLIENTE,
            clienteId: ventaDb.clienteId,
            tipoMovimiento: TipoMovimientoCuenta.DEBE,
            concepto: ConceptoCuentaCorriente.VENTA,
            referenciaTipo: ReferenciaCuentaCorriente.VENTA,
            referenciaId: ventaDb.id,
            monto: ventaDb.total,
            saldoResultante: nuevoSaldo,
            ...(userId ? { createdById: userId } : {}),
          },
        });

        await tx.cliente.update({
          where: { id: ventaDb.clienteId },
          data: { saldoCuentaCorriente: nuevoSaldo },
        });
      } else {
        const numeroRecibo = await this.documentoSecuenciaService.siguienteNumero(
          TIPOS_SECUENCIA.COBRANZA,
          tx,
        );

        const cobranza = await tx.cobranza.create({
          data: {
            numeroRecibo,
            clienteId: ventaDb.clienteId,
            fecha: new Date(),
            fechaCobroCheque,
            montoTotal: ventaDb.total,
            medioPago: medioPago as MedioPago,
            observaciones: `Cobro venta ${ventaDb.numero}`,
            ...withAudit(userId),
          },
        });

        cobranzaId = cobranza.id;

        await tx.cobranzaAplicacion.create({
          data: {
            cobranzaId: cobranza.id,
            ventaId: ventaDb.id,
            montoAplicado: ventaDb.total,
          },
        });
      }

      return { ventaDb, cobranzaId };
    });

    const { ventaDb: ventaConfirmada, cobranzaId } = resultado;
    const mapped = mapVenta(ventaConfirmada);
    const iva = this.configService.get<number>('impuestos.iva', 22);

    void this.alertInstantService.send(
      ALERTA_TIPOS.VENTA_CONFIRMADA,
      buildVentaAlertPayload(mapped, iva) as unknown as AlertaPayload,
      mapped.id,
    );

    if (cobranzaId) {
      const cobranza = await this.prisma.cobranza.findUnique({
        where: { id: cobranzaId },
        select: cobranzaSelect,
      });

      if (cobranza) {
        const cobranzaMapped = mapCobranza(cobranza);
        void this.alertInstantService.send(
          ALERTA_TIPOS.COBRANZA_REGISTRADA,
          buildCobranzaAlertPayload(cobranzaMapped) as unknown as AlertaPayload,
          cobranzaMapped.id,
        );
        void this.alertChequeService.processCobranzaChequeIfDue(cobranzaMapped.id);
      }
    }

    for (const detalle of ventaConfirmada.detalles) {
      if (detalle.tipoLinea !== TipoLineaDetalle.MERCADERIA) {
        continue;
      }

      const cantidadVendida = Number(detalle.cantidad);
      const cantidadDespues = await this.stockAlertService.getCantidadActual(
        detalle.productoId,
        ventaConfirmada.ubicacionOrigenId,
      );
      const cantidadAntes = cantidadDespues + cantidadVendida;

      void this.stockAlertService.checkAfterMovement(
        detalle.productoId,
        ventaConfirmada.ubicacionOrigenId,
        cantidadAntes,
      );
    }

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.CONFIRMAR,
      entidad: EntidadActividad.VENTA,
      entidadId: ventaConfirmada.id,
      referencia: ventaConfirmada.numero,
      detalle: `Venta confirmada ${ventaConfirmada.numero} por ${Number(ventaConfirmada.total).toFixed(2)}`,
    });

    return mapped;
  }

  async cancelar(id: string, userId?: string) {
    const venta = await this.findOne(id);

    if (venta.estado !== EstadoVenta.BORRADOR) {
      throw new ConflictException('Solo se pueden cancelar ventas en borrador');
    }

    const cancelada = await this.prisma.venta.update({
      where: { id },
      data: {
        estado: EstadoVenta.CANCELADA,
        ...withUpdatedBy(userId),
      },
      select: ventaSelect,
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.CANCELAR,
      entidad: EntidadActividad.VENTA,
      entidadId: cancelada.id,
      referencia: cancelada.numero,
      detalle: `Venta cancelada ${cancelada.numero} por ${Number(cancelada.total).toFixed(2)}`,
    });

    return mapVenta(cancelada);
  }

  async anular(id: string, userId?: string) {
    const venta = await this.findOne(id);

    if (venta.estado !== EstadoVenta.CONFIRMADA) {
      throw new ConflictException(
        'Solo se pueden anular ventas confirmadas',
      );
    }

    if (venta.formaPago === FormaPagoVenta.CUENTA_CORRIENTE) {
      const cobranzasActivas = await this.prisma.cobranzaAplicacion.count({
        where: {
          ventaId: id,
          cobranza: { estado: EstadoCobranza.ACTIVA },
        },
      });

      if (cobranzasActivas > 0) {
        throw new ConflictException(
          'Anule las cobranzas aplicadas a esta venta antes de anularla',
        );
      }
    }

    const lineasRevertir = lineasStockAnulacionVenta(
      venta.detalles.map((detalle) => ({
        productoId: detalle.productoId,
        tipoLinea: detalle.tipoLinea,
        cantidad: detalle.cantidad,
      })),
    );

    const lineasNegativas = lineasRevertir.filter((linea) => linea.cantidad < 0);
    if (lineasNegativas.length > 0) {
      await this.ensureStockDisponible(
        venta.ubicacionOrigenId,
        lineasNegativas.map((linea) => ({
          productoId: linea.productoId,
          cantidad: Math.abs(linea.cantidad),
          productoNombre:
            venta.detalles.find((d) => d.productoId === linea.productoId)
              ?.productoNombre ?? linea.productoId,
        })),
      );
    }

    const cancelada = await this.prisma.$transaction(async (tx) => {
      for (const linea of lineasRevertir) {
        await tx.movimientoStock.create({
          data: {
            productoId: linea.productoId,
            ubicacionId: venta.ubicacionOrigenId,
            tipo: TipoMovimientoStock.VENTA,
            cantidad: linea.cantidad,
            referenciaId: id,
            motivo: `Anulación venta ${venta.numero}`,
            fecha: new Date(),
            ...(userId ? { createdById: userId } : {}),
          },
        });
      }

      if (venta.formaPago === FormaPagoVenta.CUENTA_CORRIENTE) {
        const cliente = await tx.cliente.findUniqueOrThrow({
          where: { id: venta.clienteId },
        });

        const nuevoSaldo =
          Number(cliente.saldoCuentaCorriente) - venta.total;

        await tx.movimientoCuentaCorriente.create({
          data: {
            terceroTipo: TerceroTipo.CLIENTE,
            clienteId: venta.clienteId,
            tipoMovimiento: TipoMovimientoCuenta.HABER,
            concepto: ConceptoCuentaCorriente.VENTA,
            referenciaTipo: ReferenciaCuentaCorriente.VENTA,
            referenciaId: id,
            monto: venta.total,
            saldoResultante: nuevoSaldo,
            ...(userId ? { createdById: userId } : {}),
          },
        });

        await tx.cliente.update({
          where: { id: venta.clienteId },
          data: { saldoCuentaCorriente: nuevoSaldo },
        });
      } else {
        const aplicaciones = await tx.cobranzaAplicacion.findMany({
          where: { ventaId: id, cobranza: { estado: EstadoCobranza.ACTIVA } },
          select: { cobranzaId: true },
        });

        for (const aplicacion of aplicaciones) {
          await anularCobranzaEnTransaccion(tx, aplicacion.cobranzaId, {
            userId,
            revertirCuentaCorriente: false,
          });
        }
      }

      return tx.venta.update({
        where: { id },
        data: {
          estado: EstadoVenta.CANCELADA,
          estadoPago: EstadoPago.PENDIENTE,
          ...withUpdatedBy(userId),
        },
        select: ventaSelect,
      });
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.ANULAR,
      entidad: EntidadActividad.VENTA,
      entidadId: cancelada.id,
      referencia: cancelada.numero,
      detalle: `Venta anulada ${cancelada.numero} por ${Number(cancelada.total).toFixed(2)}`,
    });

    return mapVenta(cancelada);
  }

  async remove(id: string) {
    const venta = await this.findOne(id);

    if (venta.estado !== EstadoVenta.BORRADOR) {
      throw new ConflictException('Solo se pueden eliminar ventas en borrador');
    }

    await this.prisma.venta.delete({ where: { id } });

    return { message: 'Venta eliminada correctamente' };
  }

  async listClientes() {
    const clientes = await this.prisma.cliente.findMany({
      where: { deletedAt: null, activo: true },
      select: {
        id: true,
        codigo: true,
        razonSocial: true,
        saldoCuentaCorriente: true,
        limiteCredito: true,
      },
      orderBy: { razonSocial: 'asc' },
    });

    return clientes.map((cliente) => ({
      id: cliente.id,
      codigo: cliente.codigo,
      razonSocial: cliente.razonSocial,
      saldoCuentaCorriente: Number(cliente.saldoCuentaCorriente),
      limiteCredito:
        cliente.limiteCredito !== null
          ? Number(cliente.limiteCredito)
          : null,
    }));
  }

  async listUbicaciones() {
    return this.prisma.ubicacion.findMany({
      where: { deletedAt: null, activo: true },
      select: { id: true, nombre: true, tipo: true },
      orderBy: { nombre: 'asc' },
    });
  }

  private validateFormaPago(
    formaPago: FormaPagoVenta,
    medioPago?: MedioPago,
  ): void {
    if (formaPago === FormaPagoVenta.CONTADO && !medioPago) {
      throw new BadRequestException(
        'Debe indicar el medio de pago para ventas al contado',
      );
    }
  }

  private async ensureStockDisponible(
    ubicacionId: string,
    detalles: Array<{
      productoId: string;
      cantidad: number;
      productoNombre: string;
    }>,
  ): Promise<void> {
    const agrupados = new Map<
      string,
      { cantidad: number; productoNombre: string }
    >();

    for (const detalle of detalles) {
      const existente = agrupados.get(detalle.productoId);
      if (existente) {
        existente.cantidad += detalle.cantidad;
      } else {
        agrupados.set(detalle.productoId, {
          cantidad: detalle.cantidad,
          productoNombre: detalle.productoNombre,
        });
      }
    }

    for (const [productoId, { cantidad, productoNombre }] of agrupados) {
      const result = await this.prisma.movimientoStock.aggregate({
        where: {
          productoId,
          ubicacionId,
        },
        _sum: { cantidad: true },
      });

      const disponible = Number(result._sum.cantidad ?? 0);

      if (disponible < cantidad) {
        throw new ConflictException(
          `Stock insuficiente para "${productoNombre}". Disponible: ${disponible}, solicitado: ${cantidad}`,
        );
      }
    }
  }

  private calcularTotales(
    detalles: VentaDetalleDto[],
    descuentoMonto: number,
    descuentoPorcentaje: number,
  ) {
    return calcularTotalesDocumento(
      detalles,
      descuentoMonto,
      descuentoPorcentaje,
      this.configService.get<number>('impuestos.iva', 22),
    );
  }

  private async ensureCliente(clienteId: string): Promise<void> {
    const cliente = await this.prisma.cliente.findFirst({
      where: { id: clienteId, deletedAt: null, activo: true },
    });

    if (!cliente) {
      throw new NotFoundException(`Cliente ${clienteId} no encontrado`);
    }
  }

  private async ensureUbicacion(ubicacionId: string): Promise<void> {
    const ubicacion = await this.prisma.ubicacion.findFirst({
      where: { id: ubicacionId, deletedAt: null, activo: true },
    });

    if (!ubicacion) {
      throw new NotFoundException(`Ubicación ${ubicacionId} no encontrada`);
    }
  }

  private async ensureProductos(detalles: VentaDetalleDto[]): Promise<void> {
    const ids = [...new Set(detalles.map((d) => d.productoId))];

    const productos = await this.prisma.producto.findMany({
      where: { id: { in: ids }, deletedAt: null, activo: true },
      select: {
        id: true,
        categoria: { select: { nombre: true } },
      },
    });

    if (productos.length !== ids.length) {
      throw new BadRequestException('Uno o más productos no son válidos');
    }

    validateDetallesVenta(
      detalles,
      productos.map((p) => ({
        id: p.id,
        categoriaNombre: p.categoria?.nombre ?? null,
      })),
    );
  }
}
