import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { AlertInstantService } from './alert-instant.service';
import { StockAlertService } from './stock-alert.service';
import { ALERTA_TIPOS } from './notifications.types';

describe('StockAlertService', () => {
  let service: StockAlertService;
  let alertInstantService: { send: jest.Mock; wasAlreadySent: jest.Mock };
  let prisma: {
    movimientoStock: { aggregate: jest.Mock };
    producto: { findUnique: jest.Mock };
    ubicacion: { findUnique: jest.Mock };
    alertaEvento: { deleteMany: jest.Mock };
  };

  beforeEach(async () => {
    alertInstantService = {
      send: jest.fn(),
      wasAlreadySent: jest.fn().mockResolvedValue(false),
    };

    prisma = {
      movimientoStock: { aggregate: jest.fn() },
      producto: {
        findUnique: jest.fn().mockResolvedValue({
          linea: 'Malbec',
          descripcion: 'Reserva',
        }),
      },
      ubicacion: {
        findUnique: jest.fn().mockResolvedValue({ nombre: 'Depósito' }),
      },
      alertaEvento: { deleteMany: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StockAlertService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue(12) },
        },
        { provide: AlertInstantService, useValue: alertInstantService },
      ],
    }).compile();

    service = module.get(StockAlertService);
  });

  it('envía alerta cuando el stock cruza el umbral hacia abajo', async () => {
    await service.evaluateThresholdCrossing('p1', 'u1', 15, 8);

    expect(alertInstantService.send).toHaveBeenCalledWith(
      ALERTA_TIPOS.STOCK_BAJO,
      expect.objectContaining({ cantidad: 8, umbral: 12 }),
      'p1:u1',
    );
  });

  it('no envía si ya estaba bajo el umbral', async () => {
    await service.evaluateThresholdCrossing('p1', 'u1', 8, 6);

    expect(alertInstantService.send).not.toHaveBeenCalled();
  });
});
