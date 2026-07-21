import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EstadoCompra,
  RepartoDestino,
} from '../generated/prisma/client';
import { CajaService } from '../caja/caja.service';
import {
  getFechaEfectivaCobranza,
  getFechaEfectivaPago,
} from '../common/caja-fecha.utils';
import { buildVentaWhere } from '../common/period.utils';
import {
  getCurrentISOWeek,
  resolveISOWeek,
} from '../common/week.utils';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from './mail.service';
import {
  buildWeeklyDigestEmail,
  buildWeeklyPeriodoKey,
  formatWeekLabel,
  type WeeklyDigestStats,
} from './weekly-template.util';

@Injectable()
export class AlertWeeklyDigestService {
  private readonly logger = new Logger(AlertWeeklyDigestService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly cajaService: CajaService,
    private readonly configService: ConfigService,
  ) {}

  async sendWeeklyDigest(force = false): Promise<boolean> {
    if (!this.mailService.canSend()) {
      this.logger.debug('Resumen semanal omitido: SMTP no configurado');
      return false;
    }

    const { anio, semana } = getCurrentISOWeek();
    const periodoSemana = buildWeeklyPeriodoKey(anio, semana);

    if (!force) {
      const existing = await this.prisma.alertaDigestLog.findFirst({
        where: {
          tipo: 'weekly',
          periodoSemana,
          exito: true,
        },
      });

      if (existing) {
        this.logger.log(`Resumen semanal ${periodoSemana} ya enviado`);
        return false;
      }
    }

    const week = resolveISOWeek(anio, semana);
    const stats = await this.collectWeekStats(week.desde, week.hasta);
    const reparto = await this.cajaService.getRepartoResumen(anio, semana);

    const lineas = await Promise.all([
      this.cajaService.getRepartoLineas(anio, semana, RepartoDestino.EMPRESA),
      this.cajaService.getRepartoLineas(anio, semana, RepartoDestino.VENDEDOR),
      this.cajaService.getRepartoLineas(anio, semana, RepartoDestino.PROPIETARIO),
    ]);

    const tieneReparto =
      reparto.montoRepartido > 0 ||
      lineas.some((grupo) => grupo.length > 0);

    const frontendUrl =
      this.configService.get<string[]>('cors.origin', [])[0] ??
      'http://localhost:5173';

    const email = buildWeeklyDigestEmail({
      weekLabel: formatWeekLabel(week),
      stats,
      reparto,
      tieneReparto,
      frontendUrl,
    });

    const recipients = this.mailService.getRecipients();
    const digestLog = await this.prisma.alertaDigestLog.create({
      data: {
        destinatarios: recipients.join(', '),
        eventosCount: 0,
        exito: false,
        tipo: 'weekly',
        periodoSemana,
      },
    });

    try {
      await this.mailService.send({
        to: recipients,
        subject: email.subject,
        html: email.html,
        text: email.text,
      });

      await this.prisma.alertaDigestLog.update({
        where: { id: digestLog.id },
        data: { exito: true, error: null },
      });

      this.logger.log(`Resumen semanal ${periodoSemana} enviado`);
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Error desconocido';

      await this.prisma.alertaDigestLog.update({
        where: { id: digestLog.id },
        data: { exito: false, error: message },
      });

      this.logger.error(
        'Error al enviar resumen semanal',
        error instanceof Error ? error.stack : undefined,
      );

      return false;
    }
  }

  private async collectWeekStats(
    desde: Date,
    hasta: Date,
  ): Promise<WeeklyDigestStats> {
    const [ventas, compras, cobranzas, pagos] = await Promise.all([
      this.prisma.venta.findMany({
        where: buildVentaWhere({ desde, hasta }),
        select: { total: true },
      }),
      this.prisma.compra.findMany({
        where: {
          estado: EstadoCompra.RECIBIDA,
          fechaRecepcion: { gte: desde, lte: hasta },
        },
        select: { total: true },
      }),
      this.prisma.cobranza.findMany({
        select: {
          montoTotal: true,
          medioPago: true,
          fecha: true,
          fechaCobroCheque: true,
        },
      }),
      this.prisma.pagoProveedor.findMany({
        select: {
          monto: true,
          medioPago: true,
          fecha: true,
          fechaCobroCheque: true,
        },
      }),
    ]);

    const cobranzasEnSemana = cobranzas.filter((cobro) => {
      const efectiva = getFechaEfectivaCobranza(cobro);
      return efectiva >= desde && efectiva <= hasta;
    });

    const pagosEnSemana = pagos.filter((pago) => {
      const efectiva = getFechaEfectivaPago(pago);
      return efectiva >= desde && efectiva <= hasta;
    });

    const sum = (values: number[]) =>
      values.reduce((acc, value) => acc + value, 0);

    return {
      ventasCount: ventas.length,
      ventasTotal: sum(ventas.map((v) => Number(v.total))),
      comprasCount: compras.length,
      comprasTotal: sum(compras.map((c) => Number(c.total))),
      cobranzasCount: cobranzasEnSemana.length,
      cobranzasTotal: sum(
        cobranzasEnSemana.map((c) => Number(c.montoTotal)),
      ),
      pagosCount: pagosEnSemana.length,
      pagosTotal: sum(pagosEnSemana.map((p) => Number(p.monto))),
    };
  }
}
