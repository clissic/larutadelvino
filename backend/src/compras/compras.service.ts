import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EstadoCompra,
  Prisma,
  TipoLineaDetalle,
  TipoMovimientoStock,
  ConceptoCuentaCorriente,
  ReferenciaCuentaCorriente,
  TerceroTipo,
  TipoMovimientoCuenta,
} from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  calcularCreditoNotasAplicable,
  calcularTotalesDocumento,
  cantidadMovimientoCompra,
} from '../common/detalle-linea.utils';
import { validateDetallesCompra } from '../common/detalle-linea.validation';
import { compraSelect, mapCompra, type CompraRaw } from './compras.mapper';
import {
  CompraDetalleDto,
  CreateCompraDto,
  RecibirCompraDto,
  UpdateCompraDto,
} from './dto/compra.dto';

@Injectable()
export class ComprasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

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

    const { totales, creditoAplicado } = await this.calcularTotalesCompra(
      dto.proveedorId,
      dto.detalles,
      dto.descuento ?? 0,
      dto.descuentoPorcentaje ?? 0,
      dto.usarCredito ?? true,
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
        creditoAplicado,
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

    const proveedorId = dto.proveedorId ?? compra.proveedorId;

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

    const usarCredito =
      dto.usarCredito ??
      (compra.creditoNotas !== undefined && compra.creditoNotas > 0);

    const { totales, creditoAplicado } = await this.calcularTotalesCompra(
      proveedorId,
      detalles,
      descuento,
      descuentoPorcentaje,
      usarCredito,
    );

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.detalles) {
        await tx.compraDetalle.deleteMany({ where: { compraId: id } });
      }

      await tx.compra.update({
        where: { id },
        data: {
          proveedorId: dto.proveedorId,
          ubicacionDestinoId: dto.ubicacionDestinoId,
          fecha: dto.fecha ? new Date(dto.fecha) : undefined,
          subtotal: totales.subtotal,
          descuento: totales.descuento,
          descuentoPorcentaje: totales.descuentoPorcentaje,
          creditoAplicado,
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
      });

      return tx.compra.findUniqueOrThrow({
        where: { id },
        select: compraSelect,
      });
    });

    return mapCompra(updated);
  }

  async solicitar(id: string) {
    const compra = await this.findOne(id);

    if (compra.estado !== EstadoCompra.BORRADOR) {
      throw new ConflictException(
        'Solo se pueden solicitar compras en borrador',
      );
    }

    if (compra.detalles.length === 0) {
      throw new BadRequestException(
        'La compra debe tener al menos un producto',
      );
    }

    const solicitada = await this.prisma.$transaction(async (tx) => {
      await this.aplicarCreditoProveedor(tx, compra.proveedorId, compra.creditoNotas ?? 0);

      return tx.compra.update({
        where: { id },
        data: { estado: EstadoCompra.SOLICITADA },
        select: compraSelect,
      });
    });

    return mapCompra(solicitada);
  }

  async recibir(id: string, dto: RecibirCompraDto) {
    const compra = await this.findOne(id);

    if (compra.estado !== EstadoCompra.SOLICITADA) {
      throw new ConflictException(
        'Solo se pueden recibir compras en estado solicitada',
      );
    }

    if (dto.diferencias?.length) {
      await this.ensureDiferenciasValidas(compra, dto.diferencias);
    }

    const fechaRecepcion = dto.fechaRecepcion
      ? new Date(dto.fechaRecepcion)
      : new Date();

    const recibida = await this.prisma.$transaction(async (tx) => {
      if (dto.diferencias?.length) {
        await tx.compraDiferencia.createMany({
          data: dto.diferencias.map((diferencia) => ({
            compraId: id,
            productoId: diferencia.productoId,
            cantidad: diferencia.cantidad,
            motivo: diferencia.motivo,
            observaciones: diferencia.observaciones?.trim() || null,
          })),
        });
      }

      const compraDb = await tx.compra.update({
        where: { id },
        data: {
          estado: EstadoCompra.RECIBIDA,
          fechaRecepcion,
        },
        select: compraSelect,
      });

      await this.impactarStockRecepcion(tx, compraDb);

      const monto = Number(compraDb.total);
      const proveedor = await tx.proveedor.update({
        where: { id: compraDb.proveedorId },
        data: { saldoCuentaCorriente: { increment: monto } },
      });

      await tx.movimientoCuentaCorriente.create({
        data: {
          terceroTipo: TerceroTipo.PROVEEDOR,
          proveedorId: compraDb.proveedorId,
          fecha: fechaRecepcion,
          tipoMovimiento: TipoMovimientoCuenta.DEBE,
          concepto: ConceptoCuentaCorriente.COMPRA,
          referenciaTipo: ReferenciaCuentaCorriente.COMPRA,
          referenciaId: compraDb.id,
          monto,
          saldoResultante: Number(proveedor.saldoCuentaCorriente),
        },
      });

      return compraDb;
    });

    return mapCompra(recibida);
  }

  /** @deprecated Usar solicitar + recibir */
  async confirmar(id: string) {
    await this.solicitar(id);
    return this.recibir(id, {});
  }

  private async aplicarCreditoProveedor(
    tx: Prisma.TransactionClient,
    proveedorId: string,
    creditoAplicado: number,
  ): Promise<void> {
    if (creditoAplicado <= 0) {
      return;
    }

    const proveedor = await tx.proveedor.findUniqueOrThrow({
      where: { id: proveedorId },
      select: { credito: true },
    });

    if (Number(proveedor.credito) < creditoAplicado) {
      throw new BadRequestException(
        'El crédito disponible del proveedor es insuficiente para solicitar esta compra',
      );
    }

    await tx.proveedor.update({
      where: { id: proveedorId },
      data: { credito: { decrement: creditoAplicado } },
    });
  }

  private async revertirCreditoProveedor(
    tx: Prisma.TransactionClient,
    proveedorId: string,
    creditoAplicado: number,
  ): Promise<void> {
    if (creditoAplicado <= 0) {
      return;
    }

    await tx.proveedor.update({
      where: { id: proveedorId },
      data: { credito: { increment: creditoAplicado } },
    });
  }

  private async impactarStockRecepcion(
    tx: Prisma.TransactionClient,
    compraDb: CompraRaw,
  ): Promise<void> {
    for (const detalle of compraDb.detalles) {
      const factor = cantidadMovimientoCompra(detalle.tipoLinea);

      if (factor !== null) {
        const cantidadMovimiento =
          factor === 1 ? detalle.cantidad : detalle.cantidad.mul(-1);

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
      }

      if (
        detalle.tipoLinea === TipoLineaDetalle.MERCADERIA ||
        detalle.tipoLinea === TipoLineaDetalle.ENVASE_COMPRADO
      ) {
        await tx.producto.update({
          where: { id: detalle.productoId },
          data: { precioCompra: detalle.precioUnitario },
        });
      }
    }
  }

  private async ensureDiferenciasValidas(
    compra: Awaited<ReturnType<typeof this.findOne>>,
    diferencias: RecibirCompraDto['diferencias'],
  ): Promise<void> {
    if (!diferencias?.length) {
      return;
    }

    const productoIdsPedido = new Set(
      compra.detalles.map((detalle) => detalle.productoId),
    );

    for (const diferencia of diferencias) {
      if (!productoIdsPedido.has(diferencia.productoId)) {
        throw new BadRequestException(
          'Las diferencias solo pueden referirse a productos del pedido',
        );
      }
    }
  }

  async cancelar(id: string) {
    const compra = await this.findOne(id);

    if (
      compra.estado !== EstadoCompra.BORRADOR &&
      compra.estado !== EstadoCompra.SOLICITADA
    ) {
      throw new ConflictException(
        'Solo se pueden cancelar compras en borrador o solicitadas',
      );
    }

    const cancelada = await this.prisma.$transaction(async (tx) => {
      if (compra.estado === EstadoCompra.SOLICITADA) {
        await this.revertirCreditoProveedor(
          tx,
          compra.proveedorId,
          compra.creditoNotas ?? 0,
        );
      }

      return tx.compra.update({
        where: { id },
        data: { estado: EstadoCompra.CANCELADA },
        select: compraSelect,
      });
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
    const proveedores = await this.prisma.proveedor.findMany({
      where: { deletedAt: null, activo: true },
      select: { id: true, codigo: true, razonSocial: true, credito: true },
      orderBy: { razonSocial: 'asc' },
    });

    return proveedores.map((proveedor) => ({
      id: proveedor.id,
      codigo: proveedor.codigo,
      razonSocial: proveedor.razonSocial,
      credito: Number(proveedor.credito),
    }));
  }

  async listUbicaciones() {
    return this.prisma.ubicacion.findMany({
      where: { deletedAt: null, activo: true },
      select: { id: true, nombre: true, tipo: true },
      orderBy: { nombre: 'asc' },
    });
  }

  private async calcularTotalesCompra(
    proveedorId: string,
    detalles: CompraDetalleDto[],
    descuentoMonto: number,
    descuentoPorcentaje: number,
    usarCredito = true,
  ) {
    const proveedor = await this.prisma.proveedor.findFirst({
      where: { id: proveedorId, deletedAt: null },
      select: { credito: true },
    });

    if (!proveedor) {
      throw new NotFoundException(`Proveedor ${proveedorId} no encontrado`);
    }

    const iva = this.configService.get<number>('impuestos.iva', 22);
    const preview = calcularTotalesDocumento(
      detalles,
      descuentoMonto,
      descuentoPorcentaje,
      iva,
      0,
    );
    const creditoAplicado = usarCredito
      ? calcularCreditoNotasAplicable(
          preview.subtotalMercaderia,
          preview.creditoEnvases,
          Number(proveedor.credito),
        )
      : 0;
    const totales = calcularTotalesDocumento(
      detalles,
      descuentoMonto,
      descuentoPorcentaje,
      iva,
      creditoAplicado,
    );

    return { totales, creditoAplicado };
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
}
