import {
  ConflictException,
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TipoProveedor } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CategoriasService } from '../categorias/categorias.service';
import { isCategoriaBotellas } from '../categorias/categoria.constants';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import {
  buildNombreProducto,
  volumenLitrosDePresentacion,
} from './producto.constants';
import { mapProducto, productoSelect } from './productos.mapper';

@Injectable()
export class ProductosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categoriasService: CategoriasService,
  ) {}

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
    await this.ensureProveedorBodega(dto.proveedorId);
    await this.categoriasService.ensureCategoriaActiva(dto.categoriaId);
    await this.validatePrecioDeposito(dto.categoriaId, dto.precioDeposito);

    const linea = dto.linea.trim();
    const sigla = dto.sigla.trim();
    const descripcion = dto.descripcion?.trim() || null;

    const producto = await this.prisma.producto.create({
      data: {
        codigo: dto.codigo.trim(),
        linea,
        sigla,
        proveedorId: dto.proveedorId,
        codigoBarra: dto.codigoBarra?.trim() || null,
        descripcion,
        presentacion: dto.presentacion,
        embalaje: dto.embalaje,
        nombre: buildNombreProducto(linea, descripcion, dto.presentacion),
        volumenUnidadBase: volumenLitrosDePresentacion(dto.presentacion),
        precioCompra: dto.precioCompra,
        precioVenta: dto.precioVenta,
        precioDeposito: dto.precioDeposito ?? null,
        activo: dto.activo ?? true,
        categoriaId: dto.categoriaId,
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

    if (dto.proveedorId) {
      await this.ensureProveedorBodega(dto.proveedorId);
    }

    if (dto.categoriaId) {
      await this.categoriasService.ensureCategoriaActiva(dto.categoriaId);
    }

    const categoriaId = dto.categoriaId ?? actual.categoriaId;
    const precioDeposito =
      dto.precioDeposito !== undefined
        ? dto.precioDeposito
        : actual.precioDeposito ?? undefined;

    if (dto.categoriaId !== undefined || dto.precioDeposito !== undefined) {
      await this.validatePrecioDeposito(categoriaId, precioDeposito);
    }

    const linea = dto.linea !== undefined ? dto.linea.trim() : actual.linea;
    const sigla = dto.sigla !== undefined ? dto.sigla.trim() : actual.sigla;
    const descripcion =
      dto.descripcion !== undefined
        ? dto.descripcion?.trim() || null
        : actual.descripcion;
    const presentacion = dto.presentacion ?? actual.presentacion;

    try {
      const producto = await this.prisma.producto.update({
        where: { id },
        data: {
          codigo: dto.codigo?.trim(),
          linea: dto.linea !== undefined ? linea : undefined,
          sigla: dto.sigla !== undefined ? sigla : undefined,
          proveedorId: dto.proveedorId,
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
          nombre: buildNombreProducto(linea, descripcion, presentacion),
          volumenUnidadBase: volumenLitrosDePresentacion(presentacion),
          precioCompra: dto.precioCompra,
          precioVenta: dto.precioVenta,
          precioDeposito:
            dto.precioDeposito !== undefined
              ? dto.precioDeposito ?? null
              : undefined,
          activo: dto.activo,
          categoriaId: dto.categoriaId,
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

  private async validatePrecioDeposito(
    categoriaId: string | null,
    precioDeposito?: number | null,
  ): Promise<void> {
    if (!categoriaId) {
      return;
    }

    const categoria = await this.prisma.categoria.findFirst({
      where: { id: categoriaId, deletedAt: null },
      select: { nombre: true },
    });

    if (!categoria || !isCategoriaBotellas(categoria.nombre)) {
      return;
    }

    if (precioDeposito === undefined || precioDeposito === null) {
      throw new BadRequestException(
        'Los productos de categoría Botellas requieren precio de depósito',
      );
    }
  }

  private async ensureProveedorBodega(proveedorId: string): Promise<void> {
    const proveedor = await this.prisma.proveedor.findFirst({
      where: { id: proveedorId, deletedAt: null },
    });

    if (!proveedor) {
      throw new BadRequestException('El proveedor seleccionado no existe');
    }

    if (proveedor.tipo !== TipoProveedor.BODEGA) {
      throw new BadRequestException(
        'El proveedor seleccionado no es una bodega',
      );
    }

    if (!proveedor.activo) {
      throw new BadRequestException(
        'El proveedor seleccionado no está activo',
      );
    }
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
