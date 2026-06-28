import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { cobranzaSelect, mapCobranza } from './cobranzas.mapper';
import { CreateCobranzaDto } from './dto/cobranza.dto';

@Injectable()
export class CobranzasService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(clienteId?: string) {
    const cobranzas = await this.prisma.cobranza.findMany({
      where: clienteId ? { clienteId } : undefined,
      select: cobranzaSelect,
      orderBy: [{ fecha: 'desc' }, { createdAt: 'desc' }],
    });

    return cobranzas.map(mapCobranza);
  }

  async findOne(id: string) {
    const cobranza = await this.prisma.cobranza.findUnique({
      where: { id },
      select: cobranzaSelect,
    });

    if (!cobranza) {
      throw new NotFoundException(`Cobranza ${id} no encontrada`);
    }

    return mapCobranza(cobranza);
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
        cliente.limiteCredito !== null ? Number(cliente.limiteCredito) : null,
    }));
  }

  async getClienteDeuda(clienteId: string) {
    const cliente = await this.prisma.cliente.findFirst({
      where: { id: clienteId, deletedAt: null, activo: true },
      select: {
        id: true,
        codigo: true,
        razonSocial: true,
        saldoCuentaCorriente: true,
        limiteCredito: true,
      },
    });

    if (!cliente) {
      throw new NotFoundException(`Cliente ${clienteId} no encontrado`);
    }

    const ventas = await this.prisma.venta.findMany({
      where: {
        clienteId,
        estado: { notIn: [EstadoVenta.BORRADOR, EstadoVenta.CANCELADA] },
        formaPago: FormaPagoVenta.CUENTA_CORRIENTE,
        estadoPago: { in: [EstadoPago.PENDIENTE, EstadoPago.PARCIAL] },
      },
      select: {
        id: true,
        numero: true,
        fecha: true,
        total: true,
        estadoPago: true,
        cobranzasAplicadas: {
          select: { montoAplicado: true },
        },
      },
      orderBy: [{ fecha: 'asc' }, { createdAt: 'asc' }],
    });

    const ventasPendientes = ventas
      .map((venta) => {
        const montoPagado = venta.cobranzasAplicadas.reduce(
          (acc, aplicacion) => acc + Number(aplicacion.montoAplicado),
          0,
        );
        const total = Number(venta.total);
        const saldoPendiente = total - montoPagado;

        return {
          id: venta.id,
          numero: venta.numero,
          fecha: venta.fecha,
          total,
          montoPagado,
          saldoPendiente,
          estadoPago: venta.estadoPago,
        };
      })
      .filter((venta) => venta.saldoPendiente > 0);

    return {
      clienteId: cliente.id,
      codigo: cliente.codigo,
      razonSocial: cliente.razonSocial,
      saldoCuentaCorriente: Number(cliente.saldoCuentaCorriente),
      limiteCredito:
        cliente.limiteCredito !== null ? Number(cliente.limiteCredito) : null,
      ventasPendientes,
    };
  }

  async create(dto: CreateCobranzaDto) {
    await this.ensureCliente(dto.clienteId);
    await this.validateAplicaciones(dto);

    const cobranza = await this.prisma.$transaction(async (tx) => {
      const numeroRecibo = await this.generateNumeroRecibo(tx);

      const fechaCobroCheque =
        dto.medioPago === MedioPago.CHEQUE && dto.fechaCobroCheque
          ? new Date(dto.fechaCobroCheque)
          : null;

      const created = await tx.cobranza.create({
        data: {
          numeroRecibo,
          clienteId: dto.clienteId,
          fecha: new Date(dto.fecha),
          fechaCobroCheque,
          montoTotal: dto.montoTotal,
          medioPago: dto.medioPago,
          observaciones: dto.observaciones?.trim() || null,
          aplicaciones: {
            create: dto.aplicaciones.map((aplicacion) => ({
              ventaId: aplicacion.ventaId,
              montoAplicado: aplicacion.montoAplicado,
            })),
          },
        },
        select: cobranzaSelect,
      });

      for (const aplicacion of dto.aplicaciones) {
        await this.actualizarEstadoPagoVenta(tx, aplicacion.ventaId);
      }

      const cliente = await tx.cliente.findUniqueOrThrow({
        where: { id: dto.clienteId },
      });

      const nuevoSaldo =
        Number(cliente.saldoCuentaCorriente) - dto.montoTotal;

      await tx.movimientoCuentaCorriente.create({
        data: {
          terceroTipo: TerceroTipo.CLIENTE,
          clienteId: dto.clienteId,
          tipoMovimiento: TipoMovimientoCuenta.HABER,
          concepto: ConceptoCuentaCorriente.COBRANZA,
          referenciaTipo: ReferenciaCuentaCorriente.COBRANZA,
          referenciaId: created.id,
          monto: dto.montoTotal,
          saldoResultante: nuevoSaldo,
        },
      });

      await tx.cliente.update({
        where: { id: dto.clienteId },
        data: { saldoCuentaCorriente: nuevoSaldo },
      });

      return created;
    });

    return mapCobranza(cobranza);
  }

  private async validateAplicaciones(dto: CreateCobranzaDto): Promise<void> {
    const sumaAplicaciones = dto.aplicaciones.reduce(
      (acc, aplicacion) => acc + aplicacion.montoAplicado,
      0,
    );

    if (Math.abs(sumaAplicaciones - dto.montoTotal) > 0.01) {
      throw new BadRequestException(
        'La suma de las aplicaciones debe coincidir con el monto total',
      );
    }

    const ventaIds = [...new Set(dto.aplicaciones.map((a) => a.ventaId))];

    if (ventaIds.length !== dto.aplicaciones.length) {
      throw new BadRequestException(
        'No se puede aplicar más de un monto a la misma venta en un cobro',
      );
    }

    const ventas = await this.prisma.venta.findMany({
      where: { id: { in: ventaIds } },
      select: {
        id: true,
        numero: true,
        clienteId: true,
        estado: true,
        formaPago: true,
        total: true,
        cobranzasAplicadas: {
          select: { montoAplicado: true },
        },
      },
    });

    if (ventas.length !== ventaIds.length) {
      throw new BadRequestException('Una o más ventas no son válidas');
    }

    for (const aplicacion of dto.aplicaciones) {
      const venta = ventas.find((v) => v.id === aplicacion.ventaId);

      if (!venta) {
        continue;
      }

      if (venta.clienteId !== dto.clienteId) {
        throw new BadRequestException(
          `La venta ${venta.numero} no pertenece al cliente seleccionado`,
        );
      }

      if (
        venta.estado === EstadoVenta.BORRADOR ||
        venta.estado === EstadoVenta.CANCELADA
      ) {
        throw new BadRequestException(
          `La venta ${venta.numero} no está confirmada`,
        );
      }

      if (venta.formaPago !== FormaPagoVenta.CUENTA_CORRIENTE) {
        throw new BadRequestException(
          `La venta ${venta.numero} no es a cuenta corriente`,
        );
      }

      const montoPagado = venta.cobranzasAplicadas.reduce(
        (acc, item) => acc + Number(item.montoAplicado),
        0,
      );
      const saldoPendiente = Number(venta.total) - montoPagado;

      if (aplicacion.montoAplicado > saldoPendiente + 0.01) {
        throw new BadRequestException(
          `El monto aplicado a ${venta.numero} supera el saldo pendiente (${saldoPendiente.toFixed(2)})`,
        );
      }
    }
  }

  private async actualizarEstadoPagoVenta(
    tx: Prisma.TransactionClient,
    ventaId: string,
  ): Promise<void> {
    const venta = await tx.venta.findUniqueOrThrow({
      where: { id: ventaId },
      select: {
        total: true,
        cobranzasAplicadas: {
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

  private async generateNumeroRecibo(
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
}
