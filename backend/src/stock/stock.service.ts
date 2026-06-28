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
import { mapMovimiento, movimientoSelect, labelTipoProveedor } from './stock.mapper';

@Injectable()
export class StockService {
  constructor(private readonly prisma: PrismaService) {}

  async getStockActual(query: StockQueryDto) {
    const where = this.buildStockWhere(query);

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
        select: {
          id: true,
          codigo: true,
          linea: true,
          descripcion: true,
          presentacion: true,
          unidadBase: true,
          categoria: { select: { nombre: true } },
        },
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
          linea: producto.linea,
          descripcion: producto.descripcion,
          presentacion: producto.presentacion,
          unidadBase: producto.unidadBase,
          categoriaNombre: producto.categoria?.nombre ?? null,
          ubicacionNombre: ubicacion.nombre,
          ubicacionTipo: ubicacion.tipo,
          cantidad: Number(item._sum.cantidad ?? 0),
        };
      })
      .filter(
        (item): item is NonNullable<typeof item> =>
          item !== null && item.cantidad > 0,
      )
      .sort((a, b) => {
        const byLinea = a.linea.localeCompare(b.linea);
        if (byLinea !== 0) {
          return byLinea;
        }

        return (a.descripcion ?? '').localeCompare(b.descripcion ?? '');
      });
  }

  async listMovimientos(query: MovimientosQueryDto) {
    const where = this.buildMovimientosWhere(query);

    const movimientos = await this.prisma.movimientoStock.findMany({
      where,
      select: movimientoSelect,
      orderBy: [{ fecha: 'desc' }, { createdAt: 'desc' }],
    });

    const ventaIds = [
      ...new Set(
        movimientos
          .filter(
            (movimiento) =>
              movimiento.tipo === TipoMovimientoStock.VENTA &&
              movimiento.referenciaId,
          )
          .map((movimiento) => movimiento.referenciaId as string),
      ),
    ];

    const compraIds = [
      ...new Set(
        movimientos
          .filter(
            (movimiento) =>
              movimiento.tipo === TipoMovimientoStock.COMPRA &&
              movimiento.referenciaId,
          )
          .map((movimiento) => movimiento.referenciaId as string),
      ),
    ];

    const [ventas, compras] = await Promise.all([
      ventaIds.length > 0
        ? this.prisma.venta.findMany({
            where: { id: { in: ventaIds } },
            select: {
              id: true,
              cliente: {
                select: { razonSocial: true, nombreFantasia: true },
              },
            },
          })
        : Promise.resolve([]),
      compraIds.length > 0
        ? this.prisma.compra.findMany({
            where: { id: { in: compraIds } },
            select: {
              id: true,
              proveedor: {
                select: { razonSocial: true, tipo: true },
              },
            },
          })
        : Promise.resolve([]),
    ]);

    const contrapartePorReferencia = new Map<
      string,
      { razonSocial: string; detalle: string | null }
    >();

    for (const venta of ventas) {
      contrapartePorReferencia.set(venta.id, {
        razonSocial: venta.cliente.razonSocial,
        detalle: venta.cliente.nombreFantasia,
      });
    }

    for (const compra of compras) {
      contrapartePorReferencia.set(compra.id, {
        razonSocial: compra.proveedor.razonSocial,
        detalle: labelTipoProveedor(compra.proveedor.tipo),
      });
    }

    return movimientos.map((movimiento) => {
      const contraparte =
        (movimiento.tipo === TipoMovimientoStock.VENTA ||
          movimiento.tipo === TipoMovimientoStock.COMPRA) &&
        movimiento.referenciaId
          ? (contrapartePorReferencia.get(movimiento.referenciaId) ?? null)
          : null;

      return mapMovimiento(movimiento, contraparte);
    });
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
      where: {
        productoId,
        ubicacionId,
        tipo: { not: TipoMovimientoStock.NOTA_CREDITO_PROVEEDOR },
      },
      _sum: { cantidad: true },
    });

    return Number(result._sum.cantidad ?? 0);
  }

  private buildStockWhere(query: StockQueryDto): Prisma.MovimientoStockWhereInput {
    return {
      tipo: { not: TipoMovimientoStock.NOTA_CREDITO_PROVEEDOR },
      ...(query.productoId ? { productoId: query.productoId } : {}),
      ...(query.ubicacionId ? { ubicacionId: query.ubicacionId } : {}),
    };
  }

  private buildMovimientosWhere(
    query: MovimientosQueryDto,
  ): Prisma.MovimientoStockWhereInput {
    return {
      tipo: query.tipo
        ? query.tipo
        : { not: TipoMovimientoStock.NOTA_CREDITO_PROVEEDOR },
      ...(query.productoId ? { productoId: query.productoId } : {}),
      ...(query.ubicacionId ? { ubicacionId: query.ubicacionId } : {}),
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
