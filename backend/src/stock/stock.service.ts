import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TipoMovimientoStock } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateMovimientoStockDto,
  MovimientosQueryDto,
  StockQueryDto,
} from './dto/stock.dto';
import { mapMovimiento, movimientoSelect } from './stock.mapper';

@Injectable()
export class StockService {
  constructor(private readonly prisma: PrismaService) {}

  async getStockActual(query: StockQueryDto) {
    const where = this.buildWhere(query);

    const grouped = await this.prisma.movimientoStock.groupBy({
      by: ['productoId', 'ubicacionId'],
      where,
      _sum: { cantidad: true },
    });

    if (grouped.length === 0) {
      return [];
    }

    const productoIds = [...new Set(grouped.map((item) => item.productoId))];
    const ubicacionIds = [...new Set(grouped.map((item) => item.ubicacionId))];

    const [productos, ubicaciones] = await Promise.all([
      this.prisma.producto.findMany({
        where: { id: { in: productoIds }, deletedAt: null },
        select: { id: true, codigo: true, nombre: true, unidadBase: true },
      }),
      this.prisma.ubicacion.findMany({
        where: { id: { in: ubicacionIds }, deletedAt: null },
        select: { id: true, nombre: true, tipo: true },
      }),
    ]);

    const productoMap = new Map(productos.map((p) => [p.id, p]));
    const ubicacionMap = new Map(ubicaciones.map((u) => [u.id, u]));

    return grouped
      .map((item) => {
        const producto = productoMap.get(item.productoId);
        const ubicacion = ubicacionMap.get(item.ubicacionId);

        if (!producto || !ubicacion) {
          return null;
        }

        return {
          productoId: item.productoId,
          ubicacionId: item.ubicacionId,
          productoCodigo: producto.codigo,
          productoNombre: producto.nombre,
          unidadBase: producto.unidadBase,
          ubicacionNombre: ubicacion.nombre,
          ubicacionTipo: ubicacion.tipo,
          cantidad: Number(item._sum.cantidad ?? 0),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.productoNombre.localeCompare(b.productoNombre));
  }

  async listMovimientos(query: MovimientosQueryDto) {
    const where = this.buildWhere(query);

    const movimientos = await this.prisma.movimientoStock.findMany({
      where,
      select: movimientoSelect,
      orderBy: [{ fecha: 'desc' }, { createdAt: 'desc' }],
    });

    return movimientos.map(mapMovimiento);
  }

  async listUbicaciones() {
    return this.prisma.ubicacion.findMany({
      where: { deletedAt: null, activo: true },
      select: { id: true, nombre: true, tipo: true },
      orderBy: { nombre: 'asc' },
    });
  }

  async createMovimiento(dto: CreateMovimientoStockDto) {
    await this.ensureProducto(dto.productoId);
    await this.ensureUbicacion(dto.ubicacionId);

    const cantidad = await this.resolveCantidad(dto);

    if (cantidad < 0) {
      const stockActual = await this.getCantidadActual(
        dto.productoId,
        dto.ubicacionId,
      );

      if (stockActual + cantidad < 0) {
        throw new ConflictException(
          `Stock insuficiente. Disponible: ${stockActual}`,
        );
      }
    }

    const movimiento = await this.prisma.movimientoStock.create({
      data: {
        productoId: dto.productoId,
        ubicacionId: dto.ubicacionId,
        tipo: dto.tipo,
        cantidad,
        motivo: this.buildMotivo(dto, cantidad),
        fecha: dto.fecha ? new Date(dto.fecha) : undefined,
      },
      select: movimientoSelect,
    });

    return mapMovimiento(movimiento);
  }

  async registrarMovimientoAutomatico(data: {
    productoId: string;
    ubicacionId: string;
    tipo: typeof TipoMovimientoStock.COMPRA | typeof TipoMovimientoStock.VENTA;
    cantidad: number;
    referenciaId?: string;
    motivo?: string;
    fecha?: Date;
  }) {
    await this.ensureProducto(data.productoId);
    await this.ensureUbicacion(data.ubicacionId);

    const cantidadAbsoluta = Math.abs(data.cantidad);
    const cantidad =
      data.tipo === TipoMovimientoStock.VENTA
        ? -cantidadAbsoluta
        : cantidadAbsoluta;

    if (cantidad < 0) {
      const stockActual = await this.getCantidadActual(
        data.productoId,
        data.ubicacionId,
      );

      if (stockActual + cantidad < 0) {
        throw new ConflictException(
          `Stock insuficiente. Disponible: ${stockActual}`,
        );
      }
    }

    const movimiento = await this.prisma.movimientoStock.create({
      data: {
        productoId: data.productoId,
        ubicacionId: data.ubicacionId,
        tipo: data.tipo,
        cantidad,
        motivo: data.motivo,
        referenciaId: data.referenciaId,
        fecha: data.fecha,
      },
      select: movimientoSelect,
    });

    return mapMovimiento(movimiento);
  }

  private async resolveCantidad(dto: CreateMovimientoStockDto): Promise<number> {
    switch (dto.tipo) {
      case TipoMovimientoStock.COMPRA: {
        if (dto.cantidad === undefined || dto.cantidad <= 0) {
          throw new BadRequestException(
            'La cantidad de compra debe ser mayor a cero',
          );
        }

        return dto.cantidad;
      }

      case TipoMovimientoStock.VENTA: {
        if (dto.cantidad === undefined || dto.cantidad <= 0) {
          throw new BadRequestException(
            'La cantidad de venta debe ser mayor a cero',
          );
        }

        return -dto.cantidad;
      }

      case TipoMovimientoStock.AJUSTE: {
        if (dto.cantidad === undefined || dto.cantidad === 0) {
          throw new BadRequestException(
            'El ajuste debe tener una cantidad distinta de cero',
          );
        }

        if (!dto.motivo?.trim()) {
          throw new BadRequestException(
            'El motivo es obligatorio para ajustes',
          );
        }

        return dto.cantidad;
      }

      case TipoMovimientoStock.INVENTARIO: {
        if (dto.cantidadContada === undefined || dto.cantidadContada < 0) {
          throw new BadRequestException(
            'La cantidad contada debe ser cero o mayor',
          );
        }

        const stockActual = await this.getCantidadActual(
          dto.productoId,
          dto.ubicacionId,
        );
        const delta = dto.cantidadContada - stockActual;

        if (delta === 0) {
          throw new BadRequestException(
            'El inventario coincide con el stock actual, no hay movimiento que registrar',
          );
        }

        return delta;
      }

      default:
        throw new BadRequestException('Tipo de movimiento no soportado');
    }
  }

  private buildMotivo(
    dto: CreateMovimientoStockDto,
    cantidad: number,
  ): string | null {
    if (dto.tipo === TipoMovimientoStock.INVENTARIO) {
      const contada = dto.cantidadContada ?? 0;
      return (
        dto.motivo?.trim() ||
        `Inventario físico: ${contada} unidades (${cantidad > 0 ? '+' : ''}${cantidad})`
      );
    }

    return dto.motivo?.trim() || null;
  }

  private async getCantidadActual(
    productoId: string,
    ubicacionId: string,
  ): Promise<number> {
    const result = await this.prisma.movimientoStock.aggregate({
      where: { productoId, ubicacionId },
      _sum: { cantidad: true },
    });

    return Number(result._sum.cantidad ?? 0);
  }

  private buildWhere(
    query: StockQueryDto & { tipo?: TipoMovimientoStock },
  ): Prisma.MovimientoStockWhereInput {
    return {
      ...(query.productoId ? { productoId: query.productoId } : {}),
      ...(query.ubicacionId ? { ubicacionId: query.ubicacionId } : {}),
      ...(query.tipo ? { tipo: query.tipo } : {}),
    };
  }

  private async ensureProducto(productoId: string): Promise<void> {
    const producto = await this.prisma.producto.findFirst({
      where: { id: productoId, deletedAt: null, activo: true },
    });

    if (!producto) {
      throw new NotFoundException(`Producto ${productoId} no encontrado`);
    }
  }

  private async ensureUbicacion(ubicacionId: string): Promise<void> {
    const ubicacion = await this.prisma.ubicacion.findFirst({
      where: { id: ubicacionId, deletedAt: null, activo: true },
    });

    if (!ubicacion) {
      throw new NotFoundException(`Ubicación ${ubicacionId} no encontrada`);
    }
  }
}
