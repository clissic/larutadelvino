import { Logger } from '@nestjs/common';
import {
  AccionActividad,
  EntidadActividad,
} from '../generated/prisma/client';
import { ActividadLogService } from './actividad-log.service';

describe('ActividadLogService', () => {
  const prisma = {
    actividadLog: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    usuario: {
      findUnique: jest.fn(),
    },
  };

  let service: ActividadLogService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ActividadLogService(prisma as never);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it('registra actividad con nombre denormalizado', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      nombre: 'Ana',
      apellido: 'García',
    });
    prisma.actividadLog.create.mockResolvedValue({ id: 'log-1' });

    await service.registrarDesdeUsuario('user-1', {
      accion: AccionActividad.CREAR,
      entidad: EntidadActividad.CLIENTE,
      referencia: 'CLI-0001',
      detalle: 'Cliente creado',
    });

    expect(prisma.actividadLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        usuarioId: 'user-1',
        usuarioNombre: 'Ana García',
        accion: AccionActividad.CREAR,
        entidad: EntidadActividad.CLIENTE,
        referencia: 'CLI-0001',
        detalle: 'Cliente creado',
      }),
    });
  });

  it('no propaga error si falla la persistencia', async () => {
    prisma.usuario.findUnique.mockResolvedValue({
      nombre: 'Ana',
      apellido: 'García',
    });
    prisma.actividadLog.create.mockRejectedValue(new Error('db down'));

    await expect(
      service.registrarDesdeUsuario('user-1', {
        accion: AccionActividad.LOGIN,
        entidad: EntidadActividad.SISTEMA,
      }),
    ).resolves.toBeUndefined();
  });
});
