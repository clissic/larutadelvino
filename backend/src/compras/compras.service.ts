import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EstadoCompra,
  Prisma,
  TipoLineaDetalle,
  TipoMovimientoStock,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  calcularTotalesDocumento,
  cantidadMovimientoCompra,
} from '../common/detalle-linea.utils';
import { validateDetallesCompra } from '../common/detalle-linea.validation';
import { compraSelect, mapCompra } from './compras.mapper';
import {
  CompraDetalleDto,
  CreateCompraDto,
  UpdateCompraDto,
} from './dto/compra.dto';

@Injectable()
export class ComprasService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const compras = await this.prisma.compra.findMany({
      select: compraSelect,
      orderBy: [{ fecha: 'desc' }, { createdAt: 'desc' }],
    });

    return compras.map(mapCompra);
  }

  async findOne(id: string) {
    const compra = await this.prisma.compra.findUnique({
      where: { id },
      select: compraSelect,
    });

    if (!compra) {
      throw new NotFoundException(`Compra ${id} no encontrada`);
    }

    return mapCompra(compra);
  }

  async create(dto: CreateCompraDto) {
    await this.ensureProveedor(dto.proveedorId);
    await this.ensureUbicacion(dto.ubicacionDestinoId);
    await this.ensureProductos(dto.detalles);

    const totales = this.calcularTotales(
      dto.detalles,
      dto.descuento ?? 0,
      dto.descuentoPorcentaje ?? 0,
    );
    const numero = await this.generateNumero();

    const compra = await this.prisma.compra.create({
      data: {
        numero,
        proveedorId: dto.proveedorId,
        ubicacionDestinoId: dto.ubicacionDestinoId,
        fecha: new Date(dto.fecha),
        estado: EstadoCompra.BORRADOR,
        subtotal: totales.subtotal,
        descuento: totales.descuento,
        descuentoPorcentaje: totales.descuentoPorcentaje,
        total: totales.total,
        observaciones: dto.observaciones?.trim() || null,
        detalles: {
          create: totales.lineas,
        },
      },
      select: compraSelect,
    });

    return mapCompra(compra);
  }

  async update(id: string, dto: UpdateCompraDto) {
    const compra = await this.findOne(id);

    if (compra.estado !== EstadoCompra.BORRADOR) {
      throw new ConflictException('Solo se pueden editar compras en borrador');
    }

    if (dto.proveedorId) {
      await this.ensureProveedor(dto.proveedorId);
    }

    if (dto.ubicacionDestinoId) {
      await this.ensureUbicacion(dto.ubicacionDestinoId);
    }

    if (dto.detalles) {
      await this.ensureProductos(dto.detalles);
    }

    const descuento = dto.descuento ?? compra.descuento;
    const descuentoPorcentaje =
      dto.descuentoPorcentaje ?? compra.descuentoPorcentaje;
    const detalles = dto.detalles ?? compra.detalles.map((d) => ({
      productoId: d.productoId,
      cantidad: d.cantidad,
      precioUnitario: d.precioUnitario,
      tipoLinea: d.tipoLinea,
    }));

    const totales = this.calcularTotales(
      detalles,
      descuento,
      descuentoPorcentaje,
    );

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.detalles) {
        await tx.compraDetalle.deleteMany({ where: { compraId: id } });
      }

      return tx.compra.update({
        where: { id },
        data: {
          proveedorId: dto.proveedorId,
          ubicacionDestinoId: dto.ubicacionDestinoId,
          fecha: dto.fecha ? new Date(dto.fecha) : undefined,
          subtotal: totales.subtotal,
          descuento: totales.descuento,
          descuentoPorcentaje: totales.descuentoPorcentaje,
          total: totales.total,
          observaciones:
            dto.observaciones !== undefined
              ? dto.observaciones?.trim() || null
              : undefined,
          ...(dto.detalles
            ? {
                detalles: {
                  create: totales.lineas,
                },
              }
            : {}),
        },
        select: compraSelect,
      });
    });

    return mapCompra(updated);
  }

  async confirmar(id: string) {
    const compra = await this.findOne(id);

    if (compra.estado !== EstadoCompra.BORRADOR) {
      throw new ConflictException('La compra ya fue confirmada o cancelada');
    }

    if (compra.detalles.length === 0) {
      throw new BadRequestException(
        'La compra debe tener al menos un producto',
      );
    }

    await this.ensureStockEnvasesEntregados(
      compra.ubicacionDestinoId,
      compra.detalles
        .filter((d) => d.tipoLinea === TipoLineaDetalle.ENVASE_ENTREGADO)
        .map((d) => ({
          productoId: d.productoId,
          cantidad: d.cantidad,
          productoNombre: d.productoNombre,
        })),
    );

    const confirmada = await this.prisma.$transaction(async (tx) => {
      const compraDb = await tx.compra.update({
        where: { id },
        data: {
          estado: EstadoCompra.RECIBIDA,
          fechaRecepcion: new Date(),
        },
        select: compraSelect,
      });

      for (const detalle of compraDb.detalles) {
        const factor = cantidadMovimientoCompra(detalle.tipoLinea);
        const cantidadMovimiento =
          factor === 1
            ? detalle.cantidad
            : detalle.cantidad.mul(-1);

        await tx.movimientoStock.create({
          data: {
            productoId: detalle.productoId,
            ubicacionId: compraDb.ubicacionDestinoId,
            tipo: TipoMovimientoStock.COMPRA,
            cantidad: cantidadMovimiento,
            referenciaId: compraDb.id,
            motivo: `Compra ${compraDb.numero}`,
            fecha: compraDb.fechaRecepcion ?? new Date(),
          },
        });

        if (detalle.tipoLinea === TipoLineaDetalle.MERCADERIA) {
          await tx.producto.update({
            where: { id: detalle.productoId },
            data: { precioCompra: detalle.precioUnitario },
          });
        }
      }

      return compraDb;
    });

    return mapCompra(confirmada);
  }

  async cancelar(id: string) {
    const compra = await this.findOne(id);

    if (compra.estado !== EstadoCompra.BORRADOR) {
      throw new ConflictException('Solo se pueden cancelar compras en borrador');
    }

    const cancelada = await this.prisma.compra.update({
      where: { id },
      data: { estado: EstadoCompra.CANCELADA },
      select: compraSelect,
    });

    return mapCompra(cancelada);
  }

  async remove(id: string) {
    const compra = await this.findOne(id);

    if (compra.estado !== EstadoCompra.BORRADOR) {
      throw new ConflictException('Solo se pueden eliminar compras en borrador');
    }

    await this.prisma.compra.delete({ where: { id } });

    return { message: 'Compra eliminada correctamente' };
  }

  async listProveedores() {
    return this.prisma.proveedor.findMany({
      where: { deletedAt: null, activo: true },
      select: { id: true, codigo: true, razonSocial: true },
      orderBy: { razonSocial: 'asc' },
    });
  }

  async listUbicaciones() {
    return this.prisma.ubicacion.findMany({
      where: { deletedAt: null, activo: true },
      select: { id: true, nombre: true, tipo: true },
      orderBy: { nombre: 'asc' },
    });
  }

  private calcularTotales(
    detalles: CompraDetalleDto[],
    descuentoMonto: number,
    descuentoPorcentaje: number,
  ) {
    return calcularTotalesDocumento(detalles, descuentoMonto, descuentoPorcentaje);
  }

  private async generateNumero(): Promise<string> {
    const total = await this.prisma.compra.count();
    return `COM-${String(total + 1).padStart(4, '0')}`;
  }

  private async ensureProveedor(proveedorId: string): Promise<void> {
    const proveedor = await this.prisma.proveedor.findFirst({
      where: { id: proveedorId, deletedAt: null, activo: true },
    });

    if (!proveedor) {
      throw new NotFoundException(`Proveedor ${proveedorId} no encontrado`);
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

  private async ensureProductos(detalles: CompraDetalleDto[]): Promise<void> {
    const ids = [...new Set(detalles.map((d) => d.productoId))];

    const productos = await this.prisma.producto.findMany({
      where: { id: { in: ids }, deletedAt: null, activo: true },
      select: {
        id: true,
        categoria: { select: { nombre: true } },
      },
    });

    if (productos.length !== ids.length) {
      throw new BadRequestException('Uno o más productos no son válidos');
    }

    validateDetallesCompra(
      detalles,
      productos.map((p) => ({
        id: p.id,
        categoriaNombre: p.categoria?.nombre ?? null,
      })),
    );
  }

  private async ensureStockEnvasesEntregados(
    ubicacionId: string,
    detalles: Array<{
      productoId: string;
      cantidad: number;
      productoNombre: string;
    }>,
  ): Promise<void> {
    for (const detalle of detalles) {
      const result = await this.prisma.movimientoStock.aggregate({
        where: {
          productoId: detalle.productoId,
          ubicacionId,
        },
        _sum: { cantidad: true },
      });

      const disponible = Number(result._sum.cantidad ?? 0);

      if (disponible < detalle.cantidad) {
        throw new ConflictException(
          `Stock insuficiente de envases para "${detalle.productoNombre}". Disponible: ${disponible}`,
        );
      }
    }
  }
}
