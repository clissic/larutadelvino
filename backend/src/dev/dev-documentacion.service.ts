import { Injectable, NotFoundException } from '@nestjs/common';
import { existsSync, readFileSync, statSync } from 'fs';
import { join, resolve } from 'path';
import {
  DEV_DOCUMENTOS,
  DEV_DOCUMENTO_SLUGS,
  type DevDocumentoDef,
} from './dev-documentacion.constants';

@Injectable()
export class DevDocumentacionService {
  list(): Array<Pick<DevDocumentoDef, 'slug' | 'titulo' | 'descripcion'>> {
    return DEV_DOCUMENTOS.map(({ slug, titulo, descripcion }) => ({
      slug,
      titulo,
      descripcion,
    }));
  }

  getBySlug(slug: string): {
    slug: string;
    titulo: string;
    contenido: string;
    actualizadoEn: string | null;
  } {
    if (!DEV_DOCUMENTO_SLUGS.has(slug)) {
      throw new NotFoundException('Documento no encontrado');
    }

    const doc = DEV_DOCUMENTOS.find((item) => item.slug === slug)!;
    const absolutePath = join(this.resolveProjectRoot(), doc.relativePath);

    if (!existsSync(absolutePath)) {
      throw new NotFoundException('Archivo de documentación no disponible');
    }

    const contenido = readFileSync(absolutePath, 'utf-8');
    let actualizadoEn: string | null = null;

    try {
      actualizadoEn = statSync(absolutePath).mtime.toISOString();
    } catch {
      actualizadoEn = null;
    }

    return {
      slug: doc.slug,
      titulo: doc.titulo,
      contenido,
      actualizadoEn,
    };
  }

  private resolveProjectRoot(): string {
    const candidates = [resolve(process.cwd()), resolve(process.cwd(), '..')];

    for (const candidate of candidates) {
      if (
        existsSync(join(candidate, 'README.md')) &&
        existsSync(join(candidate, 'docs', 'business-rules.md'))
      ) {
        return candidate;
      }
    }

    throw new NotFoundException(
      'No se encontró la documentación en el servidor',
    );
  }
}
