import {

  BadRequestException,

  ConflictException,

  Injectable,

  NotFoundException,

} from '@nestjs/common';

import {

  ConceptoCuentaCorriente,

  EstadoCompra,

  MedioPago,

  Prisma,

  ReferenciaCuentaCorriente,

  TerceroTipo,

  TipoMovimientoCuenta,

} from '../generated/prisma/client';

import { PrismaService } from '../prisma/prisma.service';

import { CreateProveedorDto } from './dto/create-proveedor.dto';

import { RegistrarPagoProveedorDto } from './dto/registrar-pago-proveedor.dto';

import { UpdateProveedorDto } from './dto/update-proveedor.dto';

import { mapProveedor, proveedorSelect } from './proveedores.mapper';

import type {

  CuentaCorrienteMovimiento,

  MesDisponibleCuentaCorriente,

  ProveedorCuentaCorriente,

} from './proveedores.types';



const MESES_LABEL = [

  'Enero',

  'Febrero',

  'Marzo',

  'Abril',

  'Mayo',

  'Junio',

  'Julio',

  'Agosto',

  'Septiembre',

  'Octubre',

  'Noviembre',

  'Diciembre',

];



const MEDIO_PAGO_LABEL: Record<MedioPago, string> = {

  EFECTIVO: 'Efectivo',

  TRANSFERENCIA: 'Transferencia',

  CHEQUE: 'Cheque',

};



interface LedgerSourceEntry {

  id: string;

  fecha: Date;

  tipo: 'COMPRA' | 'PAGO';

  descripcion: string;

  referenciaId: string;

  debe: number;

  haber: number;

}



@Injectable()

export class ProveedoresService {

  constructor(private readonly prisma: PrismaService) {}



  async findAll() {

    const proveedores = await this.prisma.proveedor.findMany({

      where: { deletedAt: null },

      select: proveedorSelect,

      orderBy: { razonSocial: 'asc' },

    });



    return proveedores.map((proveedor) =>

      mapProveedor(

        proveedor,

        this.montoAdeudadoFromSaldo(Number(proveedor.saldoCuentaCorriente)),

      ),

    );

  }



  async findOne(id: string) {

    const proveedor = await this.prisma.proveedor.findFirst({

      where: { id, deletedAt: null },

      select: proveedorSelect,

    });



    if (!proveedor) {

      throw new NotFoundException(`Proveedor ${id} no encontrado`);

    }



    return mapProveedor(

      proveedor,

      this.montoAdeudadoFromSaldo(Number(proveedor.saldoCuentaCorriente)),

    );

  }



  async getMesesCuentaCorriente(

    id: string,

  ): Promise<MesDisponibleCuentaCorriente[]> {

    await this.ensureProveedorExists(id);



    const entries = await this.buildLedgerSourceEntries(id);

    const monthKeys = new Set<string>();



    for (const entry of entries) {

      monthKeys.add(this.monthKey(entry.fecha));

    }



    const now = new Date();

    monthKeys.add(this.monthKey(now));



    return [...monthKeys]

      .map((key) => {

        const [anio, mes] = key.split('-').map(Number);

        return {

          mes,

          anio,

          label: `${MESES_LABEL[mes - 1]} ${anio}`,

        };

      })

      .sort((a, b) => b.anio - a.anio || b.mes - a.mes);

  }



  async getCuentaCorriente(

    id: string,

    mes: number,

    anio: number,

  ): Promise<ProveedorCuentaCorriente> {

    const proveedor = await this.ensureProveedorExists(id);



    if (mes < 1 || mes > 12) {

      throw new BadRequestException('El mes debe estar entre 1 y 12');

    }



    const monthStart = new Date(anio, mes - 1, 1);

    const monthEnd = new Date(anio, mes, 0, 23, 59, 59, 999);

    const entries = await this.buildLedgerSourceEntries(id);



    let saldoAnterior = 0;

    for (const entry of entries) {

      if (entry.fecha < monthStart) {

        saldoAnterior = this.roundMoney(

          saldoAnterior + entry.debe - entry.haber,

        );

      }

    }



    const monthEntries = entries.filter(

      (entry) => entry.fecha >= monthStart && entry.fecha <= monthEnd,

    );



    const movimientos: CuentaCorrienteMovimiento[] = [];

    let saldo = saldoAnterior;



    if (saldoAnterior !== 0) {

      movimientos.push({

        id: `saldo-anterior-${anio}-${mes}`,

        fecha: monthStart,

        tipo: 'SALDO_ANTERIOR',

        descripcion:

          saldoAnterior > 0

            ? 'Deuda del mes anterior'

            : 'Saldo a favor del mes anterior',

        debe: saldoAnterior > 0 ? saldoAnterior : 0,

        haber: saldoAnterior < 0 ? Math.abs(saldoAnterior) : 0,

        saldo: saldoAnterior,

      });

    }



    for (const entry of monthEntries) {

      saldo = this.roundMoney(saldo + entry.debe - entry.haber);

      movimientos.push({

        id: entry.id,

        fecha: entry.fecha,

        tipo: entry.tipo,

        descripcion: entry.descripcion,

        referenciaId: entry.referenciaId,

        debe: entry.debe,

        haber: entry.haber,

        saldo,

      });

    }



    const saldoActual = Number(proveedor.saldoCuentaCorriente);



    return {

      proveedorId: proveedor.id,

      proveedorCodigo: proveedor.codigo,

      proveedorNombre: proveedor.razonSocial,

      mes,

      anio,

      saldoActual,

      montoAdeudado: this.montoAdeudadoFromSaldo(saldoActual),

      movimientos,

    };

  }



  async registrarPago(id: string, dto: RegistrarPagoProveedorDto) {

    await this.ensureProveedorExists(id);



    const fechaPago = dto.fecha ? new Date(dto.fecha) : new Date();

    const monto = this.roundMoney(dto.monto);

    const fechaCobroCheque =

      dto.medioPago === MedioPago.CHEQUE && dto.fechaCobroCheque

        ? new Date(dto.fechaCobroCheque)

        : null;



    const pago = await this.prisma.$transaction(async (tx) => {

      const numeroRecibo = await this.generateNumeroRecibo(tx);



      const created = await tx.pagoProveedor.create({

        data: {

          numeroRecibo,

          proveedorId: id,

          fecha: fechaPago,

          monto,

          medioPago: dto.medioPago,

          fechaCobroCheque,

          observaciones: dto.observaciones?.trim() || null,

        },

      });



      const proveedor = await tx.proveedor.update({

        where: { id },

        data: { saldoCuentaCorriente: { decrement: monto } },

      });



      const nuevoSaldo = Number(proveedor.saldoCuentaCorriente);



      await tx.movimientoCuentaCorriente.create({

        data: {

          terceroTipo: TerceroTipo.PROVEEDOR,

          proveedorId: id,

          fecha: fechaPago,

          tipoMovimiento: TipoMovimientoCuenta.HABER,

          concepto: ConceptoCuentaCorriente.PAGO,

          referenciaTipo: ReferenciaCuentaCorriente.PAGO_PROVEEDOR,

          referenciaId: created.id,

          monto,

          saldoResultante: nuevoSaldo,

        },

      });



      return created;

    });



    return {

      id: pago.id,

      numeroRecibo: pago.numeroRecibo,

      proveedorId: pago.proveedorId,

      fecha: pago.fecha,

      monto: Number(pago.monto),

      medioPago: pago.medioPago,

      fechaCobroCheque: pago.fechaCobroCheque,

      observaciones: pago.observaciones,

    };

  }



  async create(dto: CreateProveedorDto) {

    if (dto.rut) {

      await this.ensureRutDisponible(dto.rut);

    }



    const codigo = await this.generateCodigo();



    const proveedor = await this.prisma.proveedor.create({

      data: {

        codigo,

        razonSocial: dto.razonSocial.trim(),

        tipo: dto.tipo,

        documento: dto.rut?.trim() || null,

        direccion: dto.direccion?.trim() || null,

        telefono: dto.telefono?.trim() || null,

        email: dto.email?.trim() || null,

      },

      select: proveedorSelect,

    });



    return mapProveedor(proveedor);

  }



  async update(id: string, dto: UpdateProveedorDto) {

    await this.findOne(id);



    if (dto.rut) {

      await this.ensureRutDisponible(dto.rut, id);

    }



    try {

      const proveedor = await this.prisma.proveedor.update({

        where: { id },

        data: {

          razonSocial: dto.razonSocial?.trim(),

          tipo: dto.tipo,

          documento:

            dto.rut !== undefined ? dto.rut?.trim() || null : undefined,

          direccion:

            dto.direccion !== undefined

              ? dto.direccion?.trim() || null

              : undefined,

          telefono:

            dto.telefono !== undefined ? dto.telefono?.trim() || null : undefined,

          email: dto.email !== undefined ? dto.email?.trim() || null : undefined,

        },

        select: proveedorSelect,

      });



      return mapProveedor(

        proveedor,

        this.montoAdeudadoFromSaldo(Number(proveedor.saldoCuentaCorriente)),

      );

    } catch (error) {

      this.handlePrismaError(error, id);

    }

  }



  async remove(id: string) {

    await this.findOne(id);



    await this.prisma.proveedor.update({

      where: { id },

      data: { deletedAt: new Date(), activo: false },

    });



    return { message: 'Proveedor eliminado correctamente' };

  }



  private async buildLedgerSourceEntries(

    proveedorId: string,

  ): Promise<LedgerSourceEntry[]> {

    const [compras, pagos] = await Promise.all([

      this.prisma.compra.findMany({

        where: { proveedorId, estado: EstadoCompra.RECIBIDA },

        select: {

          id: true,

          numero: true,

          total: true,

          fecha: true,

          fechaRecepcion: true,

        },

      }),

      this.prisma.pagoProveedor.findMany({

        where: { proveedorId },

        select: {

          id: true,

          numeroRecibo: true,

          monto: true,

          medioPago: true,

          fecha: true,

          fechaCobroCheque: true,

        },

      }),

    ]);



    const entries: Array<LedgerSourceEntry & { sortAt: number }> = [

      ...compras.map((compra) => {

        const fecha = compra.fechaRecepcion ?? compra.fecha;

        return {

          id: compra.id,

          fecha,

          sortAt: fecha.getTime(),

          tipo: 'COMPRA' as const,

          descripcion: `Compra ${compra.numero}`,

          referenciaId: compra.id,

          debe: Number(compra.total),

          haber: 0,

        };

      }),

      ...pagos.map((pago) => ({

        id: pago.id,

        fecha: pago.fecha,

        sortAt: pago.fecha.getTime() + 1,

        tipo: 'PAGO' as const,

        descripcion: this.describePagoProveedor(pago),

        referenciaId: pago.id,

        debe: 0,

        haber: Number(pago.monto),

      })),

    ];



    return entries

      .sort((a, b) => a.sortAt - b.sortAt || a.tipo.localeCompare(b.tipo))

      .map(({ sortAt: _sortAt, ...entry }) => entry);

  }



  private async ensureProveedorExists(id: string) {

    const proveedor = await this.prisma.proveedor.findFirst({

      where: { id, deletedAt: null },

      select: {

        id: true,

        codigo: true,

        razonSocial: true,

        saldoCuentaCorriente: true,

      },

    });



    if (!proveedor) {

      throw new NotFoundException(`Proveedor ${id} no encontrado`);

    }



    return proveedor;

  }



  private montoAdeudadoFromSaldo(saldo: number): number {

    return this.roundMoney(Math.max(0, saldo));

  }



  private describePagoProveedor(pago: {

    numeroRecibo: string;

    medioPago: MedioPago;

    fechaCobroCheque: Date | null;

  }): string {

    if (pago.medioPago === MedioPago.CHEQUE && pago.fechaCobroCheque) {

      const cobro = pago.fechaCobroCheque.toLocaleDateString('es-AR');

      return `Pago ${pago.numeroRecibo} (Cheque — cobro ${cobro})`;

    }



    return `Pago ${pago.numeroRecibo} (${MEDIO_PAGO_LABEL[pago.medioPago]})`;

  }



  private monthKey(date: Date): string {

    return `${date.getFullYear()}-${date.getMonth() + 1}`;

  }



  private roundMoney(value: number): number {

    return Math.round(value * 100) / 100;

  }



  private async generateNumeroRecibo(

    tx: Prisma.TransactionClient,

  ): Promise<string> {

    const total = await tx.pagoProveedor.count();

    return `PAG-${String(total + 1).padStart(4, '0')}`;

  }



  private async generateCodigo(): Promise<string> {

    const total = await this.prisma.proveedor.count();

    return `PROV-${String(total + 1).padStart(4, '0')}`;

  }



  private async ensureRutDisponible(

    rut: string,

    excludeId?: string,

  ): Promise<void> {

    const existente = await this.prisma.proveedor.findFirst({

      where: {

        documento: rut.trim(),

        deletedAt: null,

        ...(excludeId ? { NOT: { id: excludeId } } : {}),

      },

    });



    if (existente) {

      throw new ConflictException(`El RUT "${rut}" ya está registrado`);

    }

  }



  private handlePrismaError(error: unknown, id: string): never {

    if (

      error instanceof Prisma.PrismaClientKnownRequestError &&

      error.code === 'P2025'

    ) {

      throw new NotFoundException(`Proveedor ${id} no encontrado`);

    }



    throw error;

  }

}


