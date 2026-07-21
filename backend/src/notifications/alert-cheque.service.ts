import { Injectable, Logger } from '@nestjs/common';

import { MedioPago } from '../generated/prisma/client';

import { PrismaService } from '../prisma/prisma.service';

import { AlertInstantService } from './alert-instant.service';

import { ALERTA_TIPOS } from './notifications.types';



@Injectable()

export class AlertChequeService {

  private readonly logger = new Logger(AlertChequeService.name);



  constructor(

    private readonly prisma: PrismaService,

    private readonly alertInstantService: AlertInstantService,

  ) {}



  private getDayBounds(date: Date): { start: Date; end: Date } {

    const start = new Date(date);

    start.setHours(0, 0, 0, 0);

    const end = new Date(date);

    end.setHours(23, 59, 59, 999);

    return { start, end };

  }



  private isChequeDue(fechaCobroCheque: Date): boolean {

    const { end } = this.getDayBounds(new Date());

    return fechaCobroCheque.getTime() <= end.getTime();

  }



  async processChequesForDate(date = new Date()): Promise<void> {

    const { start, end } = this.getDayBounds(date);



    const [cobranzas, pagos] = await Promise.all([

      this.prisma.cobranza.findMany({

        where: {

          medioPago: MedioPago.CHEQUE,

          fechaCobroCheque: { gte: start, lte: end },

        },

        include: {

          cliente: { select: { razonSocial: true } },

        },

      }),

      this.prisma.pagoProveedor.findMany({

        where: {

          medioPago: MedioPago.CHEQUE,

          fechaCobroCheque: { gte: start, lte: end },

        },

        include: {

          proveedor: { select: { razonSocial: true } },

        },

      }),

    ]);



    for (const cobranza of cobranzas) {

      await this.sendCobranzaChequeEfectivizado(cobranza);

    }



    for (const pago of pagos) {

      await this.sendPagoChequeEfectivizado(pago);

    }



    this.logger.log(

      `Cheques procesados para ${date.toLocaleDateString('es-AR')}: ${cobranzas.length} cobranza(s), ${pagos.length} pago(s)`,

    );

  }



  async processCobranzaChequeIfDue(cobranzaId: string): Promise<void> {

    const cobranza = await this.prisma.cobranza.findUnique({

      where: { id: cobranzaId },

      include: {

        cliente: { select: { razonSocial: true } },

      },

    });



    if (!cobranza) {

      return;

    }



    await this.sendCobranzaChequeEfectivizado(cobranza);

  }



  async processPagoChequeIfDue(pagoId: string): Promise<void> {

    const pago = await this.prisma.pagoProveedor.findUnique({

      where: { id: pagoId },

      include: {

        proveedor: { select: { razonSocial: true } },

      },

    });



    if (!pago) {

      return;

    }



    await this.sendPagoChequeEfectivizado(pago);

  }



  private async sendCobranzaChequeEfectivizado(cobranza: {

    id: string;

    numeroRecibo: string;

    montoTotal: { toString(): string } | number;

    medioPago: MedioPago;

    fechaCobroCheque: Date | null;

    cliente: { razonSocial: string };

  }): Promise<void> {

    if (

      cobranza.medioPago !== MedioPago.CHEQUE ||

      !cobranza.fechaCobroCheque ||

      !this.isChequeDue(cobranza.fechaCobroCheque)

    ) {

      return;

    }



    await this.alertInstantService.send(

      ALERTA_TIPOS.CHEQUE_CLIENTE_ACREDITADO,

      {

        clienteNombre: cobranza.cliente.razonSocial,

        numeroRecibo: cobranza.numeroRecibo,

        monto: Number(cobranza.montoTotal),

        fechaEfectiva: cobranza.fechaCobroCheque.toISOString(),

      },

      cobranza.id,

    );

  }



  private async sendPagoChequeEfectivizado(pago: {

    id: string;

    numeroRecibo: string;

    monto: { toString(): string } | number;

    medioPago: MedioPago;

    fechaCobroCheque: Date | null;

    proveedor: { razonSocial: string };

  }): Promise<void> {

    if (

      pago.medioPago !== MedioPago.CHEQUE ||

      !pago.fechaCobroCheque ||

      !this.isChequeDue(pago.fechaCobroCheque)

    ) {

      return;

    }



    await this.alertInstantService.send(

      ALERTA_TIPOS.CHEQUE_PROVEEDOR_DEBITADO,

      {

        proveedorNombre: pago.proveedor.razonSocial,

        numeroRecibo: pago.numeroRecibo,

        monto: Number(pago.monto),

        fechaEfectiva: pago.fechaCobroCheque.toISOString(),

      },

      pago.id,

    );

  }

}


