import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import {
  buildNombreProducto,
  volumenLitrosDePresentacion,
} from './producto.constants';
import { mapProducto, productoSelect } from './productos.mapper';

@Injectable()
export class ProductosService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const productos = await this.prisma.producto.findMany({
      where: { deletedAt: null },
      select: productoSelect,
      orderBy: [{ linea: 'asc' }, { sigla: 'asc' }],
    });

    return productos.map(mapProducto);
  }

  async findOne(id: string) {
    const producto = await this.prisma.producto.findFirst({
      where: { id, deletedAt: null },
      select: productoSelect,
    });

    if (!producto) {
      throw new NotFoundException(`Producto ${id} no encontrado`);
    }

    return mapProducto(producto);
  }

  async create(dto: CreateProductoDto) {
    await this.ensureCodigoDisponible(dto.codigo);

    const linea = dto.linea.trim();
    const sigla = dto.sigla.trim();

    const producto = await this.prisma.producto.create({
      data: {
        codigo: dto.codigo.trim(),
        linea,
        sigla,
        bodega: dto.bodega,
        codigoBarra: dto.codigoBarra?.trim() || null,
        descripcion: dto.descripcion?.trim() || null,
        presentacion: dto.presentacion,
        embalaje: dto.embalaje,
        nombre: buildNombreProducto(linea, sigla),
        volumenUnidadBase: volumenLitrosDePresentacion(dto.presentacion),
        precioCompra: dto.precioCompra,
        precioVenta: dto.precioVenta,
        activo: dto.activo ?? true,
      },
      select: productoSelect,
    });

    return mapProducto(producto);
  }

  async update(id: string, dto: UpdateProductoDto) {
    const actual = await this.findOne(id);

    if (dto.codigo) {
      await this.ensureCodigoDisponible(dto.codigo, id);
    }

    const linea = dto.linea !== undefined ? dto.linea.trim() : actual.linea;
    const sigla = dto.sigla !== undefined ? dto.sigla.trim() : actual.sigla;
    const presentacion = dto.presentacion ?? actual.presentacion;

    try {
      const producto = await this.prisma.producto.update({
        where: { id },
        data: {
          codigo: dto.codigo?.trim(),
          linea: dto.linea !== undefined ? linea : undefined,
          sigla: dto.sigla !== undefined ? sigla : undefined,
          bodega: dto.bodega,
          codigoBarra:
            dto.codigoBarra !== undefined
              ? dto.codigoBarra?.trim() || null
              : undefined,
          descripcion:
            dto.descripcion !== undefined
              ? dto.descripcion?.trim() || null
              : undefined,
          presentacion: dto.presentacion,
          embalaje: dto.embalaje,
          nombre: buildNombreProducto(linea, sigla),
          volumenUnidadBase: volumenLitrosDePresentacion(presentacion),
          precioCompra: dto.precioCompra,
          precioVenta: dto.precioVenta,
          activo: dto.activo,
        },
        select: productoSelect,
      });

      return mapProducto(producto);
    } catch (error) {
      this.handlePrismaError(error, id);
    }
  }

  async remove(id: string) {
    await this.findOne(id);

    await this.prisma.producto.update({
      where: { id },
      data: { deletedAt: new Date(), activo: false },
    });

    return { message: 'Producto eliminado correctamente' };
  }

  private async ensureCodigoDisponible(
    codigo: string,
    excludeId?: string,
  ): Promise<void> {
    const existente = await this.prisma.producto.findFirst({
      where: {
        codigo: codigo.trim(),
        deletedAt: null,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });

    if (existente) {
      throw new ConflictException(
        `El código interno "${codigo}" ya está en uso`,
      );
    }
  }

  private handlePrismaError(error: unknown, id: string): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new NotFoundException(`Producto ${id} no encontrado`);
    }

    throw error;
  }
}
