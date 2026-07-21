import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AccionActividad,
  EstadoCompra,
  EstadoPago,
  EntidadActividad,
  Prisma,
  TipoLineaDetalle,
  TipoMovimientoStock,
  ConceptoCuentaCorriente,
  ReferenciaCuentaCorriente,
  TerceroTipo,
  TipoMovimientoCuenta,
} from '../generated/prisma/client';
import { ActividadLogService } from '../common/actividad-log.service';
import { PrismaService } from '../prisma/prisma.service';
import { AlertInstantService } from '../notifications/alert-instant.service';
import { StockAlertService } from '../notifications/stock-alert.service';
import { ALERTA_TIPOS, type AlertaPayload } from '../notifications/notifications.types';
import { buildCompraSolicitadaAlertPayload } from '../notifications/compra-solicitada-email.util';
import { buildCompraRecibidaAlertPayload } from '../notifications/compra-recibida-email.util';
import {
  calcularCreditoNotasAplicable,
  calcularTotalesDocumento,
} from '../common/detalle-linea.utils';
import {
  calcularStockMercaderiaPorProducto,
  validarDiferenciasRecepcionStock,
  type CompraDiferenciaStockInput,
} from './compra-recepcion-stock.util';
import { validateDetallesCompra } from '../common/detalle-linea.validation';
import { withAudit, withUpdatedBy } from '../common/audit.utils';
import { DocumentoSecuenciaService } from '../common/documento-secuencia.service';
import { TIPOS_SECUENCIA } from '../common/documento-secuencia.constants';
import { lineasStockAnulacionCompra } from './compra-anulacion.util';
import {
  lineasStockAnulacionVentaHistorica,
  lineasStockVentaHistorica,
} from './compra-historica-stock.util';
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
    private readonly actividadLog: ActividadLogService,
    private readonly configService: ConfigService,
    private readonly alertInstantService: AlertInstantService,
    private readonly stockAlertService: StockAlertService,
    private readonly documentoSecuenciaService: DocumentoSecuenciaService,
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

  async create(dto: CreateCompraDto, userId?: string) {
    await this.ensureProveedor(dto.proveedorId);
    await this.ensureUbicacion(dto.ubicacionDestinoId);
    await this.ensureProductos(dto.detalles);

    const esHistorica = dto.compraHistorica === true;
    const usarCredito = esHistorica ? false : (dto.usarCredito ?? true);

    const { totales, creditoAplicado } = await this.calcularTotalesCompra(
      dto.proveedorId,
      dto.detalles,
      dto.descuento ?? 0,
      dto.descuentoPorcentaje ?? 0,
      usarCredito,
    );
    const numero = await this.documentoSecuenciaService.siguienteNumero(
      TIPOS_SECUENCIA.COMPRA,
    );

    const fechaCompra = new Date(dto.fecha);

    if (esHistorica) {
      const compra = await this.prisma.$transaction(async (tx) => {
        const compraDb = await tx.compra.create({
          data: {
            numero,
            proveedorId: dto.proveedorId,
            ubicacionDestinoId: dto.ubicacionDestinoId,
            fecha: fechaCompra,
            fechaRecepcion: fechaCompra,
            estado: EstadoCompra.RECIBIDA,
            estadoPago: EstadoPago.PAGADO,
            esHistorica: true,
            subtotal: totales.subtotal,
            descuento: totales.descuento,
            descuentoPorcentaje: totales.descuentoPorcentaje,
            creditoAplicado: 0,
            total: totales.total,
            observaciones: dto.observaciones?.trim() || null,
            ...withAudit(userId),
            detalles: {
              create: totales.lineas,
            },
          },
          select: compraSelect,
        });

        await this.impactarStockRecepcion(tx, compraDb, userId);
        await this.impactarStockVentaHistorica(tx, compraDb, userId);

        return compraDb;
      });

      void this.actividadLog.registrarDesdeUsuario(userId, {
        accion: AccionActividad.CREAR,
        entidad: EntidadActividad.COMPRA,
        entidadId: compra.id,
        referencia: compra.numero,
        detalle: `Compra histórica ${compra.numero} por ${Number(compra.total).toFixed(2)}`,
      });

      return mapCompra(compra);
    }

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
        ...withAudit(userId),
        detalles: {
          create: totales.lineas,
        },
      },
      select: compraSelect,
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.CREAR,
      entidad: EntidadActividad.COMPRA,
      entidadId: compra.id,
      referencia: compra.numero,
      detalle: `Compra creada ${compra.numero} por ${Number(compra.total).toFixed(2)}`,
    });

    return mapCompra(compra);
  }

  async update(id: string, dto: UpdateCompraDto, userId?: string) {
    const compra = await this.findOne(id);

    if (
      compra.estado !== EstadoCompra.BORRADOR &&
      compra.estado !== EstadoCompra.SOLICITADA &&
      compra.estado !== EstadoCompra.RECIBIDA &&
      compra.estado !== EstadoCompra.CANCELADA
    ) {
      throw new ConflictException(
        'Solo se pueden editar compras en borrador, solicitadas, recibidas o canceladas',
      );
    }

    const proveedorId = dto.proveedorId ?? compra.proveedorId;
    const ubicacionDestinoId =
      dto.ubicacionDestinoId ?? compra.ubicacionDestinoId;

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

    let totales: Awaited<
      ReturnType<typeof this.calcularTotalesCompra>
    >['totales'];
    let creditoAplicado: number;

    if (
      compra.estado === EstadoCompra.RECIBIDA ||
      compra.estado === EstadoCompra.CANCELADA
    ) {
      // Crédito NC ya definido en el documento; no se recalcula contra saldo disponible.
      const iva = this.configService.get<number>('impuestos.iva', 22);
      creditoAplicado = compra.esHistorica ? 0 : (compra.creditoNotas ?? 0);
      totales = calcularTotalesDocumento(
        detalles,
        descuento,
        descuentoPorcentaje,
        iva,
        creditoAplicado,
      );
    } else {
      const usarCredito =
        dto.usarCredito ??
        (compra.creditoNotas !== undefined && compra.creditoNotas > 0);
      const calculado = await this.calcularTotalesCompra(
        proveedorId,
        detalles,
        descuento,
        descuentoPorcentaje,
        usarCredito,
      );
      totales = calculado.totales;
      creditoAplicado = calculado.creditoAplicado;
    }

    const fechaCompra = dto.fecha ? new Date(dto.fecha) : undefined;

    if (compra.estado === EstadoCompra.RECIBIDA) {
      const compraDbPrevia = await this.prisma.compra.findUniqueOrThrow({
        where: { id },
        select: compraSelect,
      });

      await this.validarStockParaRevertirRecepcion(compraDbPrevia);

      const updated = await this.prisma.$transaction(async (tx) => {
        await this.revertirImpactoRecepcion(tx, compraDbPrevia, userId);

        if (dto.detalles) {
          await tx.compraDetalle.deleteMany({ where: { compraId: id } });
        }

        await tx.compra.update({
          where: { id },
          data: {
            proveedorId,
            ubicacionDestinoId,
            fecha: fechaCompra,
            ...(compra.esHistorica && fechaCompra
              ? { fechaRecepcion: fechaCompra }
              : {}),
            subtotal: totales.subtotal,
            descuento: totales.descuento,
            descuentoPorcentaje: totales.descuentoPorcentaje,
            creditoAplicado,
            total: totales.total,
            observaciones:
              dto.observaciones !== undefined
                ? dto.observaciones?.trim() || null
                : undefined,
            ...withUpdatedBy(userId),
            ...(dto.detalles
              ? {
                  detalles: {
                    create: totales.lineas,
                  },
                }
              : {}),
          },
        });

        const compraDb = await tx.compra.findUniqueOrThrow({
          where: { id },
          select: compraSelect,
        });

        await this.aplicarImpactoRecepcion(tx, compraDb, userId);
        return compraDb;
      });

      void this.actividadLog.registrarDesdeUsuario(userId, {
        accion: AccionActividad.MODIFICAR,
        entidad: EntidadActividad.COMPRA,
        entidadId: updated.id,
        referencia: updated.numero,
        detalle: `Compra recibida actualizada ${updated.numero} por ${Number(updated.total).toFixed(2)}`,
      });

      return mapCompra(updated);
    }

    // BORRADOR, SOLICITADA o CANCELADA: actualización de cabecera/líneas sin impacto de recepción.
    const updated = await this.prisma.$transaction(async (tx) => {
      if (compra.estado === EstadoCompra.SOLICITADA) {
        await this.revertirCreditoProveedor(
          tx,
          compra.proveedorId,
          compra.creditoNotas ?? 0,
        );
      }

      if (dto.detalles) {
        await tx.compraDetalle.deleteMany({ where: { compraId: id } });
      }

      await tx.compra.update({
        where: { id },
        data: {
          proveedorId: dto.proveedorId,
          ubicacionDestinoId: dto.ubicacionDestinoId,
          fecha: fechaCompra,
          ...(compra.estado === EstadoCompra.CANCELADA &&
          compra.esHistorica &&
          fechaCompra
            ? { fechaRecepcion: fechaCompra }
            : {}),
          subtotal: totales.subtotal,
          descuento: totales.descuento,
          descuentoPorcentaje: totales.descuentoPorcentaje,
          creditoAplicado,
          total: totales.total,
          observaciones:
            dto.observaciones !== undefined
              ? dto.observaciones?.trim() || null
              : undefined,
          ...withUpdatedBy(userId),
          ...(dto.detalles
            ? {
                detalles: {
                  create: totales.lineas,
                },
              }
            : {}),
        },
      });

      if (compra.estado === EstadoCompra.SOLICITADA) {
        await this.aplicarCreditoProveedor(tx, proveedorId, creditoAplicado);
      }

      return tx.compra.findUniqueOrThrow({
        where: { id },
        select: compraSelect,
      });
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.MODIFICAR,
      entidad: EntidadActividad.COMPRA,
      entidadId: updated.id,
      referencia: updated.numero,
      detalle: `Compra actualizada ${updated.numero} por ${Number(updated.total).toFixed(2)}`,
    });

    return mapCompra(updated);
  }

  async restaurarRecibida(id: string, userId?: string) {
    const compra = await this.findOne(id);

    if (compra.estado !== EstadoCompra.CANCELADA) {
      throw new ConflictException(
        'Solo se pueden restaurar como recibidas las compras canceladas',
      );
    }

    if (compra.detalles.length === 0) {
      throw new BadRequestException(
        'La compra debe tener al menos un producto para restaurarla como recibida',
      );
    }

    const fueRecibidaAntes = compra.fechaRecepcion != null;
    const creditoAplicado = compra.esHistorica ? 0 : (compra.creditoNotas ?? 0);

    const restaurada = await this.prisma.$transaction(async (tx) => {
      // Si se canceló antes de recibir, el crédito NC fue revertido (o nunca consumido).
      // Si se anuló estando recibida, el crédito ya quedó consumido y no se vuelve a descontar.
      if (!fueRecibidaAntes && creditoAplicado > 0 && !compra.esHistorica) {
        await this.aplicarCreditoProveedor(
          tx,
          compra.proveedorId,
          creditoAplicado,
        );
      }

      const fechaRecepcion = compra.fechaRecepcion
        ? new Date(compra.fechaRecepcion)
        : new Date(compra.fecha);

      await tx.compra.update({
        where: { id },
        data: {
          estado: EstadoCompra.RECIBIDA,
          fechaRecepcion,
          estadoPago: compra.esHistorica
            ? EstadoPago.PAGADO
            : undefined,
          ...withUpdatedBy(userId),
        },
      });

      const compraDb = await tx.compra.findUniqueOrThrow({
        where: { id },
        select: compraSelect,
      });

      await this.aplicarImpactoRecepcion(tx, compraDb, userId);
      return compraDb;
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.RECIBIR,
      entidad: EntidadActividad.COMPRA,
      entidadId: restaurada.id,
      referencia: restaurada.numero,
      detalle: `Compra cancelada restaurada como recibida ${restaurada.numero} por ${Number(restaurada.total).toFixed(2)}`,
    });

    return mapCompra(restaurada);
  }

  async solicitar(id: string, userId?: string) {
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

    const mapped = mapCompra(solicitada);
    const iva = this.configService.get<number>('impuestos.iva', 22);

    void this.alertInstantService.send(
      ALERTA_TIPOS.COMPRA_SOLICITADA,
      buildCompraSolicitadaAlertPayload(mapped, iva) as unknown as AlertaPayload,
      mapped.id,
    );

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.SOLICITAR,
      entidad: EntidadActividad.COMPRA,
      entidadId: mapped.id,
      referencia: mapped.numero,
      detalle: `Compra solicitada ${mapped.numero} por ${mapped.total.toFixed(2)}`,
    });

    return mapped;
  }

  async recibir(id: string, dto: RecibirCompraDto, userId?: string) {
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
          ...withUpdatedBy(userId),
        },
        select: compraSelect,
      });

      await this.impactarStockRecepcion(tx, compraDb, userId);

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
          ...(userId ? { createdById: userId } : {}),
        },
      });

      return compraDb;
    });

    const mapped = mapCompra(recibida);
    const iva = this.configService.get<number>('impuestos.iva', 22);
    void this.alertInstantService.send(
      ALERTA_TIPOS.COMPRA_RECIBIDA,
      buildCompraRecibidaAlertPayload(mapped, iva) as unknown as AlertaPayload,
      mapped.id,
    );

    const diferenciasStock = this.mapDiferenciasStock(recibida.diferencias);
    const stockPorProducto = calcularStockMercaderiaPorProducto(
      recibida.detalles.map((detalle) => ({
        productoId: detalle.productoId,
        tipoLinea: detalle.tipoLinea,
        cantidad: Number(detalle.cantidad),
      })),
      diferenciasStock,
    );

    for (const [productoId, cantidadIngresada] of stockPorProducto) {
      if (cantidadIngresada <= 0) {
        continue;
      }

      const cantidadDespues = await this.stockAlertService.getCantidadActual(
        productoId,
        recibida.ubicacionDestinoId,
      );
      const cantidadAntes = cantidadDespues - cantidadIngresada;

      void this.stockAlertService.checkAfterMovement(
        productoId,
        recibida.ubicacionDestinoId,
        cantidadAntes,
      );
    }

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.RECIBIR,
      entidad: EntidadActividad.COMPRA,
      entidadId: recibida.id,
      referencia: recibida.numero,
      detalle: `Compra recibida ${recibida.numero} por ${Number(recibida.total).toFixed(2)}`,
    });

    return mapped;
  }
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

  private mapDiferenciasStock(
    diferencias: CompraRaw['diferencias'],
  ): CompraDiferenciaStockInput[] {
    return diferencias.map((diferencia) => ({
      productoId: diferencia.productoId,
      cantidad: Number(diferencia.cantidad),
      motivo: diferencia.motivo,
    }));
  }

  private async impactarStockRecepcion(
    tx: Prisma.TransactionClient,
    compraDb: CompraRaw,
    userId?: string,
  ): Promise<void> {
    const diferenciasStock = this.mapDiferenciasStock(compraDb.diferencias);
    const detallesStock = compraDb.detalles.map((detalle) => ({
      productoId: detalle.productoId,
      tipoLinea: detalle.tipoLinea,
      cantidad: Number(detalle.cantidad),
    }));
    const stockPorProducto = calcularStockMercaderiaPorProducto(
      detallesStock,
      diferenciasStock,
    );

    for (const [productoId, cantidadMovimiento] of stockPorProducto) {
      if (cantidadMovimiento > 0) {
        await tx.movimientoStock.create({
          data: {
            productoId,
            ubicacionId: compraDb.ubicacionDestinoId,
            tipo: TipoMovimientoStock.COMPRA,
            cantidad: cantidadMovimiento,
            referenciaId: compraDb.id,
            motivo: `Compra ${compraDb.numero}`,
            fecha: compraDb.fechaRecepcion ?? new Date(),
            ...(userId ? { createdById: userId } : {}),
          },
        });
      }
    }

    for (const detalle of compraDb.detalles) {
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

  private async impactarStockVentaHistorica(
    tx: Prisma.TransactionClient,
    compraDb: CompraRaw,
    userId?: string,
  ): Promise<void> {
    const diferenciasStock = this.mapDiferenciasStock(compraDb.diferencias);
    const detallesStock = compraDb.detalles.map((detalle) => ({
      productoId: detalle.productoId,
      tipoLinea: detalle.tipoLinea,
      cantidad: Number(detalle.cantidad),
    }));
    const stockPorProducto = lineasStockVentaHistorica(
      detallesStock,
      diferenciasStock,
    );
    const fecha = compraDb.fechaRecepcion ?? new Date();

    for (const [productoId, cantidadMovimiento] of stockPorProducto) {
      await tx.movimientoStock.create({
        data: {
          productoId,
          ubicacionId: compraDb.ubicacionDestinoId,
          tipo: TipoMovimientoStock.VENTA,
          cantidad: cantidadMovimiento,
          referenciaId: compraDb.id,
          motivo: `Compra histórica ${compraDb.numero} (stock ya vendido)`,
          fecha,
          ...(userId ? { createdById: userId } : {}),
        },
      });
    }
  }

  private async validarStockParaRevertirRecepcion(
    compraDb: CompraRaw,
  ): Promise<void> {
    if (compraDb.esHistorica) {
      return;
    }

    const diferenciasStock = this.mapDiferenciasStock(compraDb.diferencias);
    const detallesStock = compraDb.detalles.map((detalle) => ({
      productoId: detalle.productoId,
      tipoLinea: detalle.tipoLinea,
      cantidad: Number(detalle.cantidad),
    }));
    const stockPorProducto = lineasStockAnulacionCompra(
      detallesStock,
      diferenciasStock,
    );

    for (const [productoId, cantidad] of stockPorProducto) {
      const disponible = await this.stockAlertService.getCantidadActual(
        productoId,
        compraDb.ubicacionDestinoId,
      );
      if (disponible + cantidad < -0.001) {
        throw new ConflictException(
          `Stock insuficiente para revertir la compra en el producto ${productoId}`,
        );
      }
    }
  }

  private async revertirImpactoRecepcion(
    tx: Prisma.TransactionClient,
    compraDb: CompraRaw,
    userId?: string,
  ): Promise<void> {
    const diferenciasStock = this.mapDiferenciasStock(compraDb.diferencias);
    const detallesStock = compraDb.detalles.map((detalle) => ({
      productoId: detalle.productoId,
      tipoLinea: detalle.tipoLinea,
      cantidad: Number(detalle.cantidad),
    }));
    const stockPorProducto = lineasStockAnulacionCompra(
      detallesStock,
      diferenciasStock,
    );
    const stockVentaPorProducto = lineasStockAnulacionVentaHistorica(
      detallesStock,
      diferenciasStock,
    );
    const fecha = new Date();

    for (const [productoId, cantidad] of stockPorProducto) {
      await tx.movimientoStock.create({
        data: {
          productoId,
          ubicacionId: compraDb.ubicacionDestinoId,
          tipo: TipoMovimientoStock.COMPRA,
          cantidad,
          referenciaId: compraDb.id,
          motivo: `Ajuste por modificación compra ${compraDb.numero}`,
          fecha,
          ...(userId ? { createdById: userId } : {}),
        },
      });
    }

    if (compraDb.esHistorica) {
      for (const [productoId, cantidad] of stockVentaPorProducto) {
        await tx.movimientoStock.create({
          data: {
            productoId,
            ubicacionId: compraDb.ubicacionDestinoId,
            tipo: TipoMovimientoStock.VENTA,
            cantidad,
            referenciaId: compraDb.id,
            motivo: `Ajuste por modificación compra histórica ${compraDb.numero}`,
            fecha,
            ...(userId ? { createdById: userId } : {}),
          },
        });
      }
      return;
    }

    const monto = Number(compraDb.total);
    const proveedor = await tx.proveedor.findUniqueOrThrow({
      where: { id: compraDb.proveedorId },
    });
    const nuevoSaldo = Number(proveedor.saldoCuentaCorriente) - monto;

    await tx.movimientoCuentaCorriente.create({
      data: {
        terceroTipo: TerceroTipo.PROVEEDOR,
        proveedorId: compraDb.proveedorId,
        fecha,
        tipoMovimiento: TipoMovimientoCuenta.HABER,
        concepto: ConceptoCuentaCorriente.COMPRA,
        referenciaTipo: ReferenciaCuentaCorriente.COMPRA,
        referenciaId: compraDb.id,
        monto,
        saldoResultante: nuevoSaldo,
        ...(userId ? { createdById: userId } : {}),
      },
    });

    await tx.proveedor.update({
      where: { id: compraDb.proveedorId },
      data: { saldoCuentaCorriente: nuevoSaldo },
    });
  }

  private async aplicarImpactoRecepcion(
    tx: Prisma.TransactionClient,
    compraDb: CompraRaw,
    userId?: string,
  ): Promise<void> {
    await this.impactarStockRecepcion(tx, compraDb, userId);

    if (compraDb.esHistorica) {
      await this.impactarStockVentaHistorica(tx, compraDb, userId);
      return;
    }

    const monto = Number(compraDb.total);
    const proveedor = await tx.proveedor.update({
      where: { id: compraDb.proveedorId },
      data: { saldoCuentaCorriente: { increment: monto } },
    });

    await tx.movimientoCuentaCorriente.create({
      data: {
        terceroTipo: TerceroTipo.PROVEEDOR,
        proveedorId: compraDb.proveedorId,
        fecha: compraDb.fechaRecepcion ?? new Date(),
        tipoMovimiento: TipoMovimientoCuenta.DEBE,
        concepto: ConceptoCuentaCorriente.COMPRA,
        referenciaTipo: ReferenciaCuentaCorriente.COMPRA,
        referenciaId: compraDb.id,
        monto,
        saldoResultante: Number(proveedor.saldoCuentaCorriente),
        ...(userId ? { createdById: userId } : {}),
      },
    });
  }

  private async ensureDiferenciasValidas(
    compra: Awaited<ReturnType<typeof this.findOne>>,
    diferencias: RecibirCompraDto['diferencias'],
  ): Promise<void> {
    if (!diferencias?.length) {
      return;
    }

    const error = validarDiferenciasRecepcionStock(
      compra.detalles.map((detalle) => ({
        productoId: detalle.productoId,
        tipoLinea: detalle.tipoLinea,
        cantidad: detalle.cantidad,
      })),
      diferencias.map((diferencia) => ({
        productoId: diferencia.productoId,
        cantidad: diferencia.cantidad,
        motivo: diferencia.motivo,
      })),
    );

    if (error) {
      throw new BadRequestException(error);
    }
  }

  async cancelar(id: string, userId?: string) {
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
        data: {
          estado: EstadoCompra.CANCELADA,
          ...withUpdatedBy(userId),
        },
        select: compraSelect,
      });
    });

    const mapped = mapCompra(cancelada);
    void this.alertInstantService.send(
      ALERTA_TIPOS.COMPRA_CANCELADA,
      {
        numero: mapped.numero,
        proveedorNombre: mapped.proveedorNombre,
        total: mapped.total,
        detalle: `Compra cancelada (estado previo: ${compra.estado})`,
      },
      mapped.id,
    );

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.CANCELAR,
      entidad: EntidadActividad.COMPRA,
      entidadId: mapped.id,
      referencia: mapped.numero,
      detalle: `Compra cancelada ${mapped.numero} por ${mapped.total.toFixed(2)}`,
    });

    return mapped;
  }

  async anularRecibida(id: string, userId?: string) {
    const compra = await this.findOne(id);

    if (compra.estado !== EstadoCompra.RECIBIDA) {
      throw new ConflictException(
        'Solo se pueden anular compras recibidas',
      );
    }

    const compraDb = await this.prisma.compra.findUniqueOrThrow({
      where: { id },
      select: compraSelect,
    });

    const diferenciasStock = this.mapDiferenciasStock(compraDb.diferencias);
    const detallesStock = compraDb.detalles.map((detalle) => ({
      productoId: detalle.productoId,
      tipoLinea: detalle.tipoLinea,
      cantidad: Number(detalle.cantidad),
    }));
    const stockPorProducto = lineasStockAnulacionCompra(
      detallesStock,
      diferenciasStock,
    );
    const stockVentaPorProducto = lineasStockAnulacionVentaHistorica(
      detallesStock,
      diferenciasStock,
    );

    if (!compraDb.esHistorica) {
      for (const [productoId, cantidad] of stockPorProducto) {
        const disponible = await this.stockAlertService.getCantidadActual(
          productoId,
          compra.ubicacionDestinoId,
        );
        if (disponible + cantidad < -0.001) {
          throw new ConflictException(
            `Stock insuficiente para revertir la compra en el producto ${productoId}`,
          );
        }
      }
    }

    const cancelada = await this.prisma.$transaction(async (tx) => {
      for (const [productoId, cantidad] of stockPorProducto) {
        await tx.movimientoStock.create({
          data: {
            productoId,
            ubicacionId: compra.ubicacionDestinoId,
            tipo: TipoMovimientoStock.COMPRA,
            cantidad,
            referenciaId: id,
            motivo: `Anulación compra ${compra.numero}`,
            fecha: new Date(),
            ...(userId ? { createdById: userId } : {}),
          },
        });
      }

      if (compraDb.esHistorica) {
        for (const [productoId, cantidad] of stockVentaPorProducto) {
          await tx.movimientoStock.create({
            data: {
              productoId,
              ubicacionId: compra.ubicacionDestinoId,
              tipo: TipoMovimientoStock.VENTA,
              cantidad,
              referenciaId: id,
              motivo: `Anulación compra histórica ${compra.numero}`,
              fecha: new Date(),
              ...(userId ? { createdById: userId } : {}),
            },
          });
        }
      } else {
        const proveedor = await tx.proveedor.findUniqueOrThrow({
          where: { id: compra.proveedorId },
        });

        const nuevoSaldo =
          Number(proveedor.saldoCuentaCorriente) - compra.total;

        await tx.movimientoCuentaCorriente.create({
          data: {
            terceroTipo: TerceroTipo.PROVEEDOR,
            proveedorId: compra.proveedorId,
            tipoMovimiento: TipoMovimientoCuenta.HABER,
            concepto: ConceptoCuentaCorriente.COMPRA,
            referenciaTipo: ReferenciaCuentaCorriente.COMPRA,
            referenciaId: id,
            monto: compra.total,
            saldoResultante: nuevoSaldo,
            ...(userId ? { createdById: userId } : {}),
          },
        });

        await tx.proveedor.update({
          where: { id: compra.proveedorId },
          data: { saldoCuentaCorriente: nuevoSaldo },
        });
      }

      return tx.compra.update({
        where: { id },
        data: {
          estado: EstadoCompra.CANCELADA,
          ...withUpdatedBy(userId),
        },
        select: compraSelect,
      });
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.ANULAR,
      entidad: EntidadActividad.COMPRA,
      entidadId: cancelada.id,
      referencia: cancelada.numero,
      detalle: `Compra anulada ${cancelada.numero} por ${Number(cancelada.total).toFixed(2)}`,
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
