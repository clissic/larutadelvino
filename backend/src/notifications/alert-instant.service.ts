import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { buildInstantEmail } from './instant-template.util';
import { MailService } from './mail.service';
import type { AlertaPayload, AlertaTipo } from './notifications.types';

@Injectable()
export class AlertInstantService {
  private readonly logger = new Logger(AlertInstantService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async wasAlreadySent(tipo: AlertaTipo, referenciaId: string): Promise<boolean> {
    const existing = await this.prisma.alertaEvento.findFirst({
      where: { tipo, referenciaId },
      select: { id: true },
    });

    return Boolean(existing);
  }

  async send(
    tipo: AlertaTipo,
    payload: AlertaPayload,
    referenciaId?: string,
  ): Promise<void> {
    if (!this.mailService.canSend()) {
      this.logger.debug(`Alerta ${tipo} omitida (SMTP o destinatarios no configurados)`);
      return;
    }

    if (referenciaId && (await this.wasAlreadySent(tipo, referenciaId))) {
      this.logger.debug(`Alerta ${tipo} ya enviada para ${referenciaId}`);
      return;
    }

    const email = buildInstantEmail(tipo, payload);

    try {
      await this.mailService.sendInstant(email.subject, email.html, email.text);

      await this.prisma.alertaEvento.create({
        data: {
          tipo,
          referenciaId: referenciaId ?? null,
          payload: payload as Prisma.InputJsonValue,
        },
      });
    } catch (error) {
      this.logger.error(
        `No se pudo enviar alerta instantánea ${tipo}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
