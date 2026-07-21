import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccionActividad,
  EntidadActividad,
  Prisma,
  TipoMovimientoStock,
} from '../generated/prisma/client';
import { ActividadLogService } from '../common/actividad-log.service';
import { PrismaService } from '../prisma/prisma.service';
import { StockAlertService } from '../notifications/stock-alert.service';
import { withCreatedBy } from '../common/audit.utils';
import {
  CreateMovimientoStockDto,
  MovimientosQueryDto,
  StockQueryDto,
  UpdateMovimientoStockDto,
} from './dto/stock.dto';
import { esMovimientoEditable, mapMovimiento, movimientoSelect, labelTipoProveedor } from './stock.mapper';

@Injectable()
export class StockService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly actividadLog: ActividadLogService,
    private readonly stockAlertService: StockAlertService,
  ) {}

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

  async createMovimiento(dto: CreateMovimientoStockDto, userId?: string) {
    await this.ensureProducto(dto.productoId);
    await this.ensureUbicacion(dto.ubicacionId);

    const cantidad = await this.resolveCantidad(dto);
    const cantidadAntes = await this.getCantidadActual(
      dto.productoId,
      dto.ubicacionId,
    );

    if (cantidad < 0) {
      if (cantidadAntes + cantidad < 0) {
        throw new ConflictException(
          `Stock insuficiente. Disponible: ${cantidadAntes}`,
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
        ...withCreatedBy(userId),
      },
      select: movimientoSelect,
    });

    const mapped = mapMovimiento(movimiento);

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.CREAR,
      entidad: EntidadActividad.MOVIMIENTO_STOCK,
      entidadId: movimiento.id,
      referencia: movimiento.id,
      detalle: `Movimiento de stock ${dto.tipo} por ${cantidad} unidades`,
    });

    void this.stockAlertService.checkAfterMovement(
      dto.productoId,
      dto.ubicacionId,
      cantidadAntes,
    );

    return mapped;
  }

  async deleteMovimiento(id: string, userId?: string) {
    const existente = await this.findMovimientoEditable(id);
    const cantidadAntes = await this.getCantidadActual(
      existente.productoId,
      existente.ubicacionId,
    );

    await this.assertStockNoNegativoTrasCambio(
      existente.productoId,
      existente.ubicacionId,
      -Number(existente.cantidad),
    );

    await this.prisma.movimientoStock.delete({ where: { id } });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.ELIMINAR,
      entidad: EntidadActividad.MOVIMIENTO_STOCK,
      entidadId: id,
      referencia: existente.producto.codigo,
      detalle: `Eliminó movimiento ${existente.tipo} (${Number(existente.cantidad)} u.)`,
    });

    void this.stockAlertService.checkAfterMovement(
      existente.productoId,
      existente.ubicacionId,
      cantidadAntes,
    );

    return { message: 'Movimiento eliminado' };
  }

  async updateMovimiento(
    id: string,
    dto: UpdateMovimientoStockDto,
    userId?: string,
  ) {
    const existente = await this.findMovimientoEditable(id);

    await this.ensureProducto(dto.productoId);
    await this.ensureUbicacion(dto.ubicacionId);

    const cantidadNueva = await this.resolveCantidad(dto, {
      excludeMovimientoId: id,
      previousProductoId: existente.productoId,
      previousUbicacionId: existente.ubicacionId,
      previousCantidad: Number(existente.cantidad),
    });

    await this.assertStockTrasActualizacion(
      existente.productoId,
      existente.ubicacionId,
      Number(existente.cantidad),
      dto.productoId,
      dto.ubicacionId,
      cantidadNueva,
    );

    const cantidadAntes = await this.getCantidadActual(
      existente.productoId,
      existente.ubicacionId,
    );

    const movimiento = await this.prisma.movimientoStock.update({
      where: { id },
      data: {
        productoId: dto.productoId,
        ubicacionId: dto.ubicacionId,
        tipo: dto.tipo,
        cantidad: cantidadNueva,
        motivo: this.buildMotivo(dto, cantidadNueva),
        fecha: dto.fecha ? new Date(dto.fecha) : undefined,
      },
      select: movimientoSelect,
    });

    const mapped = mapMovimiento(movimiento);

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.MODIFICAR,
      entidad: EntidadActividad.MOVIMIENTO_STOCK,
      entidadId: movimiento.id,
      referencia: movimiento.producto.codigo,
      detalle: `Modificó movimiento ${dto.tipo} (${cantidadNueva} u.)`,
    });

    void this.stockAlertService.checkAfterMovement(
      dto.productoId,
      dto.ubicacionId,
      cantidadAntes,
    );

    if (
      dto.productoId !== existente.productoId ||
      dto.ubicacionId !== existente.ubicacionId
    ) {
      void this.stockAlertService.checkAfterMovement(
        existente.productoId,
        existente.ubicacionId,
        cantidadAntes,
      );
    }

    return mapped;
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

    const cantidadAntes = await this.getCantidadActual(
      data.productoId,
      data.ubicacionId,
    );

    if (cantidad < 0) {
      if (cantidadAntes + cantidad < 0) {
        throw new ConflictException(
          `Stock insuficiente. Disponible: ${cantidadAntes}`,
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

    void this.stockAlertService.checkAfterMovement(
      data.productoId,
      data.ubicacionId,
      cantidadAntes,
    );

    return mapMovimiento(movimiento);
  }

  private async resolveCantidad(
    dto: CreateMovimientoStockDto,
    context?: {
      excludeMovimientoId: string;
      previousProductoId: string;
      previousUbicacionId: string;
      previousCantidad: number;
    },
  ): Promise<number> {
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
        const stockSinMovimiento =
          context &&
          context.previousProductoId === dto.productoId &&
          context.previousUbicacionId === dto.ubicacionId
            ? stockActual - context.previousCantidad
            : stockActual;
        const delta = dto.cantidadContada - stockSinMovimiento;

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

  private async findMovimientoEditable(id: string) {
    const movimiento = await this.prisma.movimientoStock.findUnique({
      where: { id },
      select: movimientoSelect,
    });

    if (!movimiento) {
      throw new NotFoundException(`Movimiento ${id} no encontrado`);
    }

    if (!esMovimientoEditable(movimiento.tipo, movimiento.referenciaId)) {
      throw new BadRequestException(
        'Solo se pueden modificar o eliminar movimientos manuales sin documento asociado',
      );
    }

    return movimiento;
  }

  private async assertStockNoNegativoTrasCambio(
    productoId: string,
    ubicacionId: string,
    delta: number,
  ): Promise<void> {
    if (delta >= 0) {
      return;
    }

    const cantidadActual = await this.getCantidadActual(productoId, ubicacionId);

    if (cantidadActual + delta < 0) {
      throw new ConflictException(
        `Stock insuficiente. Disponible: ${cantidadActual}`,
      );
    }
  }

  private async assertStockTrasActualizacion(
    productoIdAnterior: string,
    ubicacionIdAnterior: string,
    cantidadAnterior: number,
    productoIdNuevo: string,
    ubicacionIdNuevo: string,
    cantidadNueva: number,
  ): Promise<void> {
    const mismoPar =
      productoIdAnterior === productoIdNuevo &&
      ubicacionIdAnterior === ubicacionIdNuevo;

    if (mismoPar) {
      const cantidadActual = await this.getCantidadActual(
        productoIdNuevo,
        ubicacionIdNuevo,
      );
      const cantidadResultante =
        cantidadActual - cantidadAnterior + cantidadNueva;

      if (cantidadResultante < 0) {
        throw new ConflictException(
          `Stock insuficiente. Disponible: ${cantidadActual - cantidadAnterior}`,
        );
      }

      return;
    }

    await this.assertStockNoNegativoTrasCambio(
      productoIdAnterior,
      ubicacionIdAnterior,
      -cantidadAnterior,
    );
    await this.assertStockNoNegativoTrasCambio(
      productoIdNuevo,
      ubicacionIdNuevo,
      cantidadNueva,
    );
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
