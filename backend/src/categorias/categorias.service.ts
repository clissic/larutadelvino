import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CATEGORIAS_PRODUCTO,
  sortCategoriasPorOrdenFijo,
} from './categoria.constants';

@Injectable()
export class CategoriasService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    await this.ensureCategoriasFijas();

    const categorias = await this.prisma.categoria.findMany({
      where: {
        deletedAt: null,
        activo: true,
        nombre: { in: [...CATEGORIAS_PRODUCTO] },
      },
      select: {
        id: true,
        nombre: true,
      },
    });

    return sortCategoriasPorOrdenFijo(categorias);
  }

  async ensureCategoriaActiva(categoriaId: string): Promise<void> {
    await this.ensureCategoriasFijas();

    const categoria = await this.prisma.categoria.findFirst({
      where: {
        id: categoriaId,
        deletedAt: null,
        activo: true,
        nombre: { in: [...CATEGORIAS_PRODUCTO] },
      },
    });

    if (!categoria) {
      throw new BadRequestException('La categoría seleccionada no es válida');
    }
  }

  private async ensureCategoriasFijas(): Promise<void> {
    for (const nombre of CATEGORIAS_PRODUCTO) {
      const existente = await this.prisma.categoria.findFirst({
        where: { nombre, deletedAt: null },
      });

      if (existente) {
        if (!existente.activo) {
          await this.prisma.categoria.update({
            where: { id: existente.id },
            data: { activo: true },
          });
        }
        continue;
      }

      await this.prisma.categoria.create({
        data: { nombre, activo: true },
      });
    }
  }
}
