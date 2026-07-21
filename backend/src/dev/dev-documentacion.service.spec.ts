import { NotFoundException } from '@nestjs/common';
import { existsSync } from 'fs';
import { join } from 'path';
import { DevDocumentacionService } from './dev-documentacion.service';

jest.mock('fs', () => ({
  existsSync: jest.fn(),
  readFileSync: jest.fn(),
  statSync: jest.fn(),
}));

const { existsSync: existsSyncMock, readFileSync, statSync } =
  jest.requireMock<typeof import('fs')>('fs');

describe('DevDocumentacionService', () => {
  let service: DevDocumentacionService;
  const originalCwd = process.cwd();

  beforeEach(() => {
    jest.clearAllMocks();
    service = new DevDocumentacionService();
    process.chdir(originalCwd);
  });

  it('lista documentos permitidos', () => {
    expect(service.list()).toEqual([
      {
        slug: 'readme',
        titulo: 'README',
        descripcion: 'Visión general del proyecto, stack y configuración',
      },
      {
        slug: 'business-rules',
        titulo: 'Reglas de negocio',
        descripcion: 'Reglas operativas, módulos y registro de actividad',
      },
    ]);
  });

  it('devuelve contenido de un documento válido', () => {
    existsSyncMock.mockImplementation((path: string) => {
      const normalized = String(path).replace(/\\/g, '/');
      return (
        normalized.endsWith('/README.md') ||
        normalized.endsWith('/docs/business-rules.md')
      );
    });
    readFileSync.mockReturnValue('# Hola');
    statSync.mockReturnValue({ mtime: new Date('2025-07-01T12:00:00.000Z') });

    const result = service.getBySlug('readme');

    expect(result.slug).toBe('readme');
    expect(result.contenido).toBe('# Hola');
    expect(result.actualizadoEn).toBe('2025-07-01T12:00:00.000Z');
    expect(readFileSync).toHaveBeenCalledWith(
      expect.stringMatching(/README\.md$/),
      'utf-8',
    );
  });

  it('rechaza slugs no permitidos', () => {
    expect(() => service.getBySlug('secret')).toThrow(NotFoundException);
  });

  it('falla si no encuentra la raíz del proyecto', () => {
    existsSyncMock.mockReturnValue(false);

    expect(() => service.getBySlug('readme')).toThrow(NotFoundException);
  });
});
