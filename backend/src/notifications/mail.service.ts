import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import type { MailMessage } from './notifications.types';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;
  private transporterReady = false;

  constructor(private readonly configService: ConfigService) {}

  isConfigured(): boolean {
    const host = this.configService.get<string>('mail.host', '');
    return Boolean(host?.trim());
  }

  isAlertsEnabled(): boolean {
    return this.configService.get<boolean>('alerts.enabled', false);
  }

  getRecipients(): string[] {
    return this.configService.get<string[]>('alerts.to', []);
  }

  canSend(): boolean {
    return (
      this.isAlertsEnabled() &&
      this.isConfigured() &&
      this.getRecipients().length > 0
    );
  }

  private getTransporter(): Transporter | null {
    if (this.transporterReady) {
      return this.transporter;
    }

    if (!this.isConfigured()) {
      this.transporterReady = true;
      return null;
    }

    const host = this.configService.get<string>('mail.host', '');
    const port = this.configService.get<number>('mail.port', 587);
    const secure = this.configService.get<boolean>('mail.secure', false);
    const user = this.configService.get<string>('mail.user', '');
    const pass = this.configService.get<string>('mail.pass', '');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user ? { user, pass } : undefined,
    });
    this.transporterReady = true;

    return this.transporter;
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.canSend()) {
      this.logger.debug('Envío de email omitido (alertas deshabilitadas o SMTP incompleto)');
      return;
    }

    const transporter = this.getTransporter();
    if (!transporter) {
      this.logger.warn('SMTP no configurado; no se envió el email');
      return;
    }

    const from = this.configService.get<string>(
      'mail.from',
      'La Ruta del Vino <noreply@localhost>',
    );

    await transporter.sendMail({
      from,
      to: message.to.join(', '),
      subject: message.subject,
      html: message.html,
      text: message.text,
    });
  }

  async sendInstant(subject: string, html: string, text: string): Promise<void> {
    await this.send({
      to: this.getRecipients(),
      subject,
      html,
      text,
    });
  }
}
