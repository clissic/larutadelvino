import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ConceptoCuentaCorriente,
  EstadoPago,
  EstadoVenta,
  FormaPagoVenta,
  MedioPago,
  Prisma,
  ReferenciaCuentaCorriente,
  TerceroTipo,
  TipoMovimientoCuenta,
  TipoMovimientoStock,
  TipoLineaDetalle,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  calcularTotalesDocumento,
  cantidadMovimientoVenta,
} from '../common/detalle-linea.utils';
import { validateDetallesVenta } from '../common/detalle-linea.validation';
import {
  ConfirmarVentaDto,
  CreateVentaDto,
  UpdateVentaDto,
  VentaDetalleDto,
} from './dto/venta.dto';
import { mapVenta, ventaSelect } from './ventas.mapper';

@Injectable()
export class VentasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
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

  async create(dto: CreateVentaDto) {
    this.validateFormaPago(dto.formaPago, dto.medioPago);
    await this.ensureCliente(dto.clienteId);
    await this.ensureUbicacion(dto.ubicacionOrigenId);
    await this.ensureProductos(dto.detalles);

    const totales = this.calcularTotales(
      dto.detalles,
      dto.descuento ?? 0,
      dto.descuentoPorcentaje ?? 0,
    );
    const numero = await this.generateNumero();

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
        detalles: {
          create: totales.lineas,
        },
      },
      select: ventaSelect,
    });

    return mapVenta(venta);
  }

  async update(id: string, dto: UpdateVentaDto) {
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
          ...(dto.detalles
            ? { detalles: { create: totales.lineas } }
            : {}),
        },
        select: ventaSelect,
      });
    });

    return mapVenta(updated);
  }

  async confirmar(id: string, dto: ConfirmarVentaDto = {}) {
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

    const confirmada = await this.prisma.$transaction(async (tx) => {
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
          },
        });

        await tx.cliente.update({
          where: { id: ventaDb.clienteId },
          data: { saldoCuentaCorriente: nuevoSaldo },
        });
      } else {
        const numeroRecibo = await this.generateNumeroCobranza(tx);

        const cobranza = await tx.cobranza.create({
          data: {
            numeroRecibo,
            clienteId: ventaDb.clienteId,
            fecha: new Date(),
            montoTotal: ventaDb.total,
            medioPago: medioPago as MedioPago,
            observaciones: `Cobro venta ${ventaDb.numero}`,
          },
        });

        await tx.cobranzaAplicacion.create({
          data: {
            cobranzaId: cobranza.id,
            ventaId: ventaDb.id,
            montoAplicado: ventaDb.total,
          },
        });
      }

      return ventaDb;
    });

    return mapVenta(confirmada);
  }

  async cancelar(id: string) {
    const venta = await this.findOne(id);

    if (venta.estado !== EstadoVenta.BORRADOR) {
      throw new ConflictException('Solo se pueden cancelar ventas en borrador');
    }

    const cancelada = await this.prisma.venta.update({
      where: { id },
      data: { estado: EstadoVenta.CANCELADA },
      select: ventaSelect,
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

  private async generateNumero(): Promise<string> {
    const total = await this.prisma.venta.count();
    return `VEN-${String(total + 1).padStart(4, '0')}`;
  }

  private async generateNumeroCobranza(
    tx: Prisma.TransactionClient,
  ): Promise<string> {
    const total = await tx.cobranza.count();
    return `COB-${String(total + 1).padStart(4, '0')}`;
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
