import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccionActividad,
  EntidadActividad,
  MedioPago,
  RepartoDestino,
  RepartoModoLinea,
  EstadoCobranza,
} from '../generated/prisma/client';
import { ActividadLogService } from '../common/actividad-log.service';
import { GrossProfitService } from '../common/gross-profit.service';
import {
  getFechaEfectivaCobranza,
  getFechaEfectivaPago,
} from '../common/caja-fecha.utils';
import {
  buildVentaWhere,
  isDateInPeriod,
  resolvePeriod,
} from '../common/period.utils';
import {
  getCurrentISOWeek,
  resolveISOWeek,
} from '../common/week.utils';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CajaCobroItem,
  CajaMovimiento,
  CajaPagoItem,
  CajaResumen,
  RepartoLineaItem,
  RepartoResumenSemanal,
} from './caja.types';
import type { CreateRepartoLineaInput } from './dto/create-reparto-linea.dto';

const MEDIO_PAGO_LABEL: Record<MedioPago, string> = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
  CHEQUE: 'Cheque',
};

const DISPONIBLE_TOLERANCE = 0.01;

@Injectable()
export class CajaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly actividadLog: ActividadLogService,
    private readonly grossProfitService: GrossProfitService,
  ) {}

  async getResumen(mes: number, anio: number): Promise<CajaResumen> {
    this.validateMes(mes);

    const period = resolvePeriod(mes, anio);
    const [cobros, pagosEnPeriodo, grossProfit] = await Promise.all([
      this.getCobranzasEnPeriodo(period),
      this.getPagosEnPeriodo(period),
      this.grossProfitService.calculateGrossProfit(buildVentaWhere(period)),
    ]);

    const cobrosTotal = this.roundMoney(
      cobros.reduce((acc, c) => acc + Number(c.montoTotal), 0),
    );
    const pagosTotal = this.roundMoney(
      pagosEnPeriodo.reduce((acc, p) => acc + Number(p.monto), 0),
    );
    const gananciaLiquida = this.roundMoney(cobrosTotal - pagosTotal);

    return {
      mes: period.mes,
      anio: period.anio,
      cobrosTotal,
      cobrosCount: cobros.length,
      pagosTotal,
      pagosCount: pagosEnPeriodo.length,
      gananciaLiquida,
      gananciaBruta: grossProfit.grossProfit,
      merchandiseNetSales: grossProfit.merchandiseNetSales,
      costOfGoodsSold: grossProfit.costOfGoodsSold,
    };
  }

  async getRepartoResumen(
    anio: number,
    semana: number,
  ): Promise<RepartoResumenSemanal> {
    this.validateSemana(semana);

    const week = resolveISOWeek(anio, semana);
    const grossProfit = await this.grossProfitService.calculateGrossProfit(
      buildVentaWhere(week),
    );
    const lineas = await this.getLineasSemana(anio, semana);
    const gananciaBruta = grossProfit.grossProfit;
    const gananciaBrutaBase = Math.max(0, gananciaBruta);
    const montoRepartido = this.roundMoney(
      lineas.reduce((acc, linea) => acc + Number(linea.monto), 0),
    );
    const montoDisponible = this.roundMoney(
      Math.max(0, gananciaBrutaBase - montoRepartido),
    );

    const totales = this.totalesPorDestino(lineas);

    return {
      anio,
      semana,
      fechaDesde: week.desde,
      fechaHasta: week.hasta,
      gananciaBruta,
      gananciaBrutaBase,
      merchandiseNetSales: grossProfit.merchandiseNetSales,
      costOfGoodsSold: grossProfit.costOfGoodsSold,
      montoRepartido,
      montoDisponible,
      empresa: totales.EMPRESA,
      vendedor: totales.VENDEDOR,
      propietario: totales.PROPIETARIO,
    };
  }

  async getRepartoLineas(
    anio: number,
    semana: number,
    destino: RepartoDestino,
  ): Promise<RepartoLineaItem[]> {
    this.validateSemana(semana);

    const lineas = await this.prisma.repartoGananciaLinea.findMany({
      where: { anio, semana, destino },
      orderBy: [{ createdAt: 'asc' }],
      include: {
        createdBy: {
          select: { nombre: true, apellido: true },
        },
      },
    });

    return lineas.map((linea) => this.mapLinea(linea));
  }

  async createRepartoLinea(
    input: CreateRepartoLineaInput,
    createdById: string,
  ): Promise<RepartoLineaItem> {
    this.validateSemana(input.semana);

    const resumen = await this.getRepartoResumen(input.anio, input.semana);
    const monto = this.resolveMontoLinea(
      input.modo,
      input.valor,
      resumen.gananciaBruta,
    );

    if (monto <= 0) {
      throw new BadRequestException('El monto del reparto debe ser mayor a cero');
    }

    if (monto > resumen.montoDisponible + DISPONIBLE_TOLERANCE) {
      throw new BadRequestException(
        `El monto supera lo disponible (${resumen.montoDisponible})`,
      );
    }

    const linea = await this.prisma.repartoGananciaLinea.create({
      data: {
        anio: input.anio,
        semana: input.semana,
        destino: input.destino,
        modo: input.modo,
        valor: input.valor,
        monto,
        observaciones: input.observaciones?.trim() || null,
        createdById,
      },
      include: {
        createdBy: {
          select: { nombre: true, apellido: true },
        },
      },
    });

    void this.actividadLog.registrarDesdeUsuario(createdById, {
      accion: AccionActividad.CREAR,
      entidad: EntidadActividad.REPARTO_GANANCIA,
      entidadId: linea.id,
      referencia: `S${input.semana}-${input.anio}`,
      detalle: `Reparto ${input.destino} por ${Number(linea.monto).toFixed(2)}`,
    });

    return this.mapLinea(linea);
  }

  async deleteRepartoLinea(id: string): Promise<{ message: string }> {
    const linea = await this.prisma.repartoGananciaLinea.findUnique({
      where: { id },
    });

    if (!linea) {
      throw new NotFoundException('Línea de reparto no encontrada');
    }

    await this.prisma.repartoGananciaLinea.delete({ where: { id } });

    return { message: 'Línea de reparto eliminada' };
  }

  async getMovimientos(mes: number, anio: number): Promise<CajaMovimiento[]> {
    this.validateMes(mes);

    const period = resolvePeriod(mes, anio);
    const [cobros, pagos] = await Promise.all([
      this.getCobranzasEnPeriodo(period),
      this.getPagosEnPeriodo(period),
    ]);

    const movimientos: Array<CajaMovimiento & { sortAt: number }> = [
      ...cobros.map((cobro) => {
        const monto = Number(cobro.montoTotal);
        const fechaEfectiva = getFechaEfectivaCobranza(cobro);

        return {
          id: cobro.id,
          fecha: fechaEfectiva,
          sortAt: fechaEfectiva.getTime(),
          tipo: 'COBRO' as const,
          descripcion: this.describeCobro(cobro),
          referenciaId: cobro.id,
          medioPago: cobro.medioPago,
          monto,
          ingreso: monto,
          egreso: 0,
        };
      }),
      ...pagos.map((pago) => {
        const monto = Number(pago.monto);
        const fechaEfectiva = getFechaEfectivaPago(pago);

        return {
          id: pago.id,
          fecha: fechaEfectiva,
          sortAt: fechaEfectiva.getTime() + 1,
          tipo: 'PAGO' as const,
          descripcion: this.describePago(pago),
          referenciaId: pago.id,
          medioPago: pago.medioPago,
          monto,
          ingreso: 0,
          egreso: monto,
        };
      }),
    ];

    return movimientos
      .sort((a, b) => a.sortAt - b.sortAt || a.tipo.localeCompare(b.tipo))
      .map(({ sortAt: _sortAt, ...movimiento }) => movimiento);
  }

  async getPagos(
    mes: number,
    anio: number,
    proveedorId?: string,
  ): Promise<CajaPagoItem[]> {
    this.validateMes(mes);

    const period = resolvePeriod(mes, anio);
    let pagos = await this.getPagosEnPeriodo(period);

    if (proveedorId) {
      pagos = pagos.filter((pago) => pago.proveedorId === proveedorId);
    }

    return pagos
      .map((pago) => {
        const fechaEfectiva = getFechaEfectivaPago(pago);

        return {
          id: pago.id,
          numeroRecibo: pago.numeroRecibo,
          proveedorId: pago.proveedorId,
          proveedorCodigo: pago.proveedor.codigo,
          proveedorNombre: pago.proveedor.razonSocial,
          fecha: pago.fecha,
          fechaCobroCheque: pago.fechaCobroCheque,
          fechaEfectiva,
          monto: Number(pago.monto),
          medioPago: pago.medioPago,
          observaciones: pago.observaciones,
        };
      })
      .sort(
        (a, b) =>
          b.fechaEfectiva.getTime() - a.fechaEfectiva.getTime() ||
          b.numeroRecibo.localeCompare(a.numeroRecibo),
      );
  }

  async getCobranzas(
    mes: number,
    anio: number,
    clienteId?: string,
  ): Promise<CajaCobroItem[]> {
    this.validateMes(mes);

    const period = resolvePeriod(mes, anio);
    let cobros = await this.getCobranzasEnPeriodo(period);

    if (clienteId) {
      cobros = cobros.filter((cobro) => cobro.clienteId === clienteId);
    }

    return cobros
      .map((cobro) => {
        const fechaEfectiva = getFechaEfectivaCobranza(cobro);

        return {
          id: cobro.id,
          numeroRecibo: cobro.numeroRecibo,
          clienteId: cobro.clienteId,
          clienteCodigo: cobro.cliente.codigo,
          clienteNombre: cobro.cliente.razonSocial,
          fecha: cobro.fecha,
          fechaCobroCheque: cobro.fechaCobroCheque,
          fechaEfectiva,
          monto: Number(cobro.montoTotal),
          medioPago: cobro.medioPago,
          observaciones: cobro.observaciones,
        };
      })
      .sort(
        (a, b) =>
          b.fechaEfectiva.getTime() - a.fechaEfectiva.getTime() ||
          b.numeroRecibo.localeCompare(a.numeroRecibo),
      );
  }

  private async getLineasSemana(anio: number, semana: number) {
    return this.prisma.repartoGananciaLinea.findMany({
      where: { anio, semana },
    });
  }

  private totalesPorDestino(
    lineas: Array<{ destino: RepartoDestino; monto: unknown }>,
  ) {
    const empty = { total: 0, count: 0 };

    const sum = (destino: RepartoDestino) => {
      const filtered = lineas.filter((linea) => linea.destino === destino);
      return {
        total: this.roundMoney(
          filtered.reduce((acc, linea) => acc + Number(linea.monto), 0),
        ),
        count: filtered.length,
      };
    };

    return {
      EMPRESA: sum(RepartoDestino.EMPRESA),
      VENDEDOR: sum(RepartoDestino.VENDEDOR),
      PROPIETARIO: sum(RepartoDestino.PROPIETARIO),
    };
  }

  private resolveMontoLinea(
    modo: RepartoModoLinea,
    valor: number,
    gananciaBruta: number,
  ): number {
    if (modo === RepartoModoLinea.PORCENTAJE) {
      if (valor <= 0 || valor > 100) {
        throw new BadRequestException(
          'El porcentaje debe estar entre 0 y 100',
        );
      }

      return this.roundMoney(Math.max(0, gananciaBruta) * (valor / 100));
    }

    if (valor <= 0) {
      throw new BadRequestException('El monto debe ser mayor a cero');
    }

    return this.roundMoney(valor);
  }

  private mapLinea(linea: {
    id: string;
    anio: number;
    semana: number;
    destino: RepartoDestino;
    modo: RepartoModoLinea;
    valor: unknown;
    monto: unknown;
    observaciones: string | null;
    createdAt: Date;
    createdBy: { nombre: string; apellido: string } | null;
  }): RepartoLineaItem {
    return {
      id: linea.id,
      anio: linea.anio,
      semana: linea.semana,
      destino: linea.destino,
      modo: linea.modo,
      valor: Number(linea.valor),
      monto: Number(linea.monto),
      observaciones: linea.observaciones,
      createdAt: linea.createdAt,
      createdByNombre: linea.createdBy
        ? `${linea.createdBy.nombre} ${linea.createdBy.apellido}`
        : null,
    };
  }

  private async getCobranzasEnPeriodo(period: ReturnType<typeof resolvePeriod>) {
    const cobros = await this.prisma.cobranza.findMany({
      where: { estado: EstadoCobranza.ACTIVA },
      select: {
        id: true,
        numeroRecibo: true,
        clienteId: true,
        fecha: true,
        fechaCobroCheque: true,
        montoTotal: true,
        medioPago: true,
        observaciones: true,
        cliente: {
          select: { codigo: true, razonSocial: true },
        },
      },
      orderBy: [{ fecha: 'asc' }, { createdAt: 'asc' }],
    });

    return cobros.filter((cobro) =>
      isDateInPeriod(getFechaEfectivaCobranza(cobro), period),
    );
  }

  private async getPagosEnPeriodo(period: ReturnType<typeof resolvePeriod>) {
    const pagos = await this.prisma.pagoProveedor.findMany({
      select: {
        id: true,
        numeroRecibo: true,
        proveedorId: true,
        fecha: true,
        fechaCobroCheque: true,
        monto: true,
        medioPago: true,
        observaciones: true,
        proveedor: {
          select: { codigo: true, razonSocial: true },
        },
      },
      orderBy: [{ fecha: 'asc' }, { createdAt: 'asc' }],
    });

    return pagos.filter((pago) =>
      isDateInPeriod(getFechaEfectivaPago(pago), period),
    );
  }

  private describeCobro(cobro: {
    numeroRecibo: string;
    medioPago: MedioPago;
    fechaCobroCheque: Date | null;
    cliente: { razonSocial: string };
  }): string {
    if (cobro.medioPago === MedioPago.CHEQUE && cobro.fechaCobroCheque) {
      const cobroCheque = cobro.fechaCobroCheque.toLocaleDateString('es-AR');
      return `Cobro ${cobro.numeroRecibo} — ${cobro.cliente.razonSocial} (Cheque — cobro ${cobroCheque})`;
    }

    return `Cobro ${cobro.numeroRecibo} — ${cobro.cliente.razonSocial} (${MEDIO_PAGO_LABEL[cobro.medioPago]})`;
  }

  private describePago(pago: {
    numeroRecibo: string;
    medioPago: MedioPago;
    fechaCobroCheque: Date | null;
    proveedor: { razonSocial: string };
  }): string {
    if (pago.medioPago === MedioPago.CHEQUE && pago.fechaCobroCheque) {
      const cobro = pago.fechaCobroCheque.toLocaleDateString('es-AR');
      return `Pago ${pago.numeroRecibo} — ${pago.proveedor.razonSocial} (Cheque — cobro ${cobro})`;
    }

    return `Pago ${pago.numeroRecibo} — ${pago.proveedor.razonSocial} (${MEDIO_PAGO_LABEL[pago.medioPago]})`;
  }

  private validateMes(mes: number): void {
    if (mes < 1 || mes > 12) {
      throw new BadRequestException('El mes debe estar entre 1 y 12');
    }
  }

  private validateSemana(semana: number): void {
    if (semana < 1 || semana > 53) {
      throw new BadRequestException('La semana debe estar entre 1 y 53');
    }
  }

  private roundMoney(value: number): number {
    return Math.round(value * 100) / 100;
  }
}

export { getCurrentISOWeek };
