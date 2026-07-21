import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { CajaService } from '../caja/caja.service';
import { PrismaService } from '../prisma/prisma.service';
import { AlertWeeklyDigestService } from './alert-weekly-digest.service';
import { MailService } from './mail.service';

describe('AlertWeeklyDigestService', () => {
  let service: AlertWeeklyDigestService;
  let mailService: { canSend: jest.Mock; getRecipients: jest.Mock; send: jest.Mock };
  let prisma: {
    alertaDigestLog: {
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
    };
    venta: { findMany: jest.Mock };
    compra: { findMany: jest.Mock };
    cobranza: { findMany: jest.Mock };
    pagoProveedor: { findMany: jest.Mock };
  };

  beforeEach(async () => {
    mailService = {
      canSend: jest.fn().mockReturnValue(true),
      getRecipients: jest.fn().mockReturnValue(['test@example.com']),
      send: jest.fn().mockResolvedValue(undefined),
    };

    prisma = {
      alertaDigestLog: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({ id: 'log-1' }),
        update: jest.fn(),
      },
      venta: { findMany: jest.fn().mockResolvedValue([]) },
      compra: { findMany: jest.fn().mockResolvedValue([]) },
      cobranza: { findMany: jest.fn().mockResolvedValue([]) },
      pagoProveedor: { findMany: jest.fn().mockResolvedValue([]) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AlertWeeklyDigestService,
        { provide: PrismaService, useValue: prisma },
        { provide: MailService, useValue: mailService },
        {
          provide: CajaService,
          useValue: {
            getRepartoResumen: jest.fn().mockResolvedValue({
              anio: 2026,
              semana: 25,
              gananciaBruta: 0,
              montoRepartido: 0,
              montoDisponible: 0,
              empresa: { total: 0, count: 0 },
              vendedor: { total: 0, count: 0 },
              propietario: { total: 0, count: 0 },
            }),
            getRepartoLineas: jest.fn().mockResolvedValue([]),
          },
        },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue(['http://localhost:5173']) },
        },
      ],
    }).compile();

    service = module.get(AlertWeeklyDigestService);
  });

  it('omite envío si ya hubo resumen exitoso de la semana', async () => {
    prisma.alertaDigestLog.findFirst.mockResolvedValue({ id: 'existing' });

    const result = await service.sendWeeklyDigest();

    expect(result).toBe(false);
    expect(mailService.send).not.toHaveBeenCalled();
  });
});
