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
  EntidadActividad,
  EstadoNotaCreditoProveedor,
  PresentacionProducto,
  TipoNotaCreditoProveedor,
} from '../generated/prisma/client';
import { ActividadLogService } from '../common/actividad-log.service';
import { isCategoriaBotellas } from '../categorias/categoria.constants';
import { calcularTotalesNotaCredito } from '../common/nota-credito.utils';
import { DocumentoSecuenciaService } from '../common/documento-secuencia.service';
import { TIPOS_SECUENCIA } from '../common/documento-secuencia.constants';
import { redondearMoneda } from '../common/moneda.utils';
import { PrismaService } from '../prisma/prisma.service';
import { AlertInstantService } from '../notifications/alert-instant.service';
import { ALERTA_TIPOS } from '../notifications/notifications.types';
import { buildNombreProducto } from '../productos/producto.constants';
import {
  CreateNotaCreditoProveedorDto,
  NotaCreditoProveedorDetalleDto,
  UpdateNotaCreditoProveedorDto,
} from './dto/nota-credito-proveedor.dto';
import {
  mapNotaCreditoProveedor,
  notaCreditoProveedorSelect,
} from './notas-credito-proveedor.mapper';

const PRESENTACIONES_ENVASES: PresentacionProducto[] = [
  PresentacionProducto.BOT_750ML,
  PresentacionProducto.BOT_1L,
  PresentacionProducto.BOT_1_5L,
  PresentacionProducto.BOT_2L,
];

@Injectable()
export class NotasCreditoProveedorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly actividadLog: ActividadLogService,
    private readonly configService: ConfigService,
    private readonly alertInstantService: AlertInstantService,
    private readonly documentoSecuenciaService: DocumentoSecuenciaService,
  ) {}

  async findAll(tipo?: TipoNotaCreditoProveedor, proveedorId?: string) {
    if (!proveedorId) {
      throw new BadRequestException('El proveedor es obligatorio');
    }

    await this.ensureProveedor(proveedorId);

    const notas = await this.prisma.notaCreditoProveedor.findMany({
      where: {
        proveedorId,
        ...(tipo ? { tipo } : {}),
      },
      select: notaCreditoProveedorSelect,
      orderBy: [{ fecha: 'desc' }, { createdAt: 'desc' }],
    });

    return notas.map(mapNotaCreditoProveedor);
  }

  async listMovimientosCredito(proveedorId: string) {
    await this.ensureProveedor(proveedorId);

    const [notas, compras] = await Promise.all([
      this.prisma.notaCreditoProveedor.findMany({
        where: {
          proveedorId,
          estado: EstadoNotaCreditoProveedor.CONFIRMADA,
        },
        select: {
          id: true,
          numero: true,
          numeroBodega: true,
          tipo: true,
          fecha: true,
          subtotal: true,
          createdAt: true,
        },
      }),
      this.prisma.compra.findMany({
        where: {
          proveedorId,
          estado: EstadoCompra.RECIBIDA,
          creditoAplicado: { gt: 0 },
        },
        select: {
          id: true,
          numero: true,
          fecha: true,
          creditoAplicado: true,
          createdAt: true,
        },
      }),
    ]);

    type MovimientoRaw = {
      id: string;
      fecha: Date;
      createdAt: Date;
      tipo: 'NOTA_CREDITO' | 'APLICACION_COMPRA';
      concepto: string;
      numeroBodega: string | null;
      notaCreditoTipo: TipoNotaCreditoProveedor | null;
      monto: number;
    };

    const movimientos: MovimientoRaw[] = [
      ...notas.map((nota) => ({
        id: nota.id,
        fecha: nota.fecha,
        createdAt: nota.createdAt,
        tipo: 'NOTA_CREDITO' as const,
        concepto: nota.numero,
        numeroBodega: nota.numeroBodega,
        notaCreditoTipo: nota.tipo,
        monto: Number(nota.subtotal),
      })),
      ...compras.map((compra) => ({
        id: compra.id,
        fecha: compra.fecha,
        createdAt: compra.createdAt,
        tipo: 'APLICACION_COMPRA' as const,
        concepto: compra.numero,
        numeroBodega: null,
        notaCreditoTipo: null,
        monto: -Number(compra.creditoAplicado),
      })),
    ];

    movimientos.sort((a, b) => {
      const fechaDiff = a.fecha.getTime() - b.fecha.getTime();
      if (fechaDiff !== 0) {
        return fechaDiff;
      }

      return a.createdAt.getTime() - b.createdAt.getTime();
    });

    let saldo = 0;

    return movimientos
      .map((movimiento) => {
        saldo = redondearMoneda(saldo + movimiento.monto);

        return {
          id: movimiento.id,
          fecha: movimiento.fecha,
          tipo: movimiento.tipo,
          concepto: movimiento.concepto,
          numeroBodega: movimiento.numeroBodega,
          notaCreditoTipo: movimiento.notaCreditoTipo,
          monto: movimiento.monto,
          saldo,
        };
      })
      .reverse();
  }

  async findOne(id: string) {
    const nota = await this.prisma.notaCreditoProveedor.findUnique({
      where: { id },
      select: notaCreditoProveedorSelect,
    });

    if (!nota) {
      throw new NotFoundException(`Nota de crédito ${id} no encontrada`);
    }

    return mapNotaCreditoProveedor(nota);
  }

  async create(dto: CreateNotaCreditoProveedorDto, userId?: string) {
    if (
      dto.tipo === TipoNotaCreditoProveedor.METAS ||
      dto.tipo === TipoNotaCreditoProveedor.MAILING
    ) {
      throw new BadRequestException(
        'Las notas de crédito por metas y mailing estarán disponibles próximamente',
      );
    }

    await this.ensureProveedor(dto.proveedorId);

    if (!dto.ubicacionId) {
      throw new BadRequestException(
        'La ubicación es obligatoria para notas de crédito de envases',
      );
    }

    await this.ensureUbicacion(dto.ubicacionId);

    const lineas = await this.buildLineasEnvases(dto.detalles ?? []);

    if (lineas.length === 0) {
      throw new BadRequestException(
        'Debe indicar al menos un envase con cantidad mayor a cero',
      );
    }

    const totales = this.calcularTotales(lineas);
    const numero = await this.generateNumero(dto.tipo);

    const nota = await this.prisma.notaCreditoProveedor.create({
      data: {
        numero,
        proveedorId: dto.proveedorId,
        tipo: dto.tipo,
        fecha: new Date(dto.fecha),
        ubicacionId: dto.ubicacionId,
        estado: EstadoNotaCreditoProveedor.BORRADOR,
        subtotal: totales.subtotal,
        total: totales.total,
        observaciones: dto.observaciones?.trim() || null,
        numeroBodega: dto.numeroBodega?.trim() || null,
        detalles: {
          create: lineas.map((linea) => ({
            productoId: linea.productoId,
            cantidad: linea.cantidad,
            precioUnitario: linea.precioUnitario,
            subtotal: linea.subtotal,
          })),
        },
      },
      select: notaCreditoProveedorSelect,
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.CREAR,
      entidad: EntidadActividad.NOTA_CREDITO,
      entidadId: nota.id,
      referencia: nota.numero,
      detalle: `Nota de crédito creada ${nota.numero} por ${Number(nota.total).toFixed(2)}`,
    });

    return mapNotaCreditoProveedor(nota);
  }

  async update(id: string, dto: UpdateNotaCreditoProveedorDto, userId?: string) {
    const nota = await this.findOne(id);

    if (nota.estado !== EstadoNotaCreditoProveedor.BORRADOR) {
      throw new ConflictException(
        'Solo se pueden editar notas de crédito en borrador',
      );
    }

    if (nota.tipo !== TipoNotaCreditoProveedor.ENVASES) {
      throw new BadRequestException(
        'Solo las notas de crédito de envases pueden editarse en esta versión',
      );
    }

    if (dto.proveedorId) {
      await this.ensureProveedor(dto.proveedorId);
    }

    if (dto.ubicacionId) {
      await this.ensureUbicacion(dto.ubicacionId);
    }

    const lineas = dto.detalles
      ? await this.buildLineasEnvases(dto.detalles)
      : nota.detalles.map((detalle) => ({
          productoId: detalle.productoId!,
          cantidad: detalle.cantidad,
          precioUnitario: detalle.precioUnitario,
          subtotal: detalle.subtotal,
        }));

    if (lineas.length === 0) {
      throw new BadRequestException(
        'Debe indicar al menos un envase con cantidad mayor a cero',
      );
    }

    const totales = this.calcularTotales(lineas);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.detalles) {
        await tx.notaCreditoProveedorDetalle.deleteMany({
          where: { notaCreditoId: id },
        });
      }

      return tx.notaCreditoProveedor.update({
        where: { id },
        data: {
          proveedorId: dto.proveedorId,
          fecha: dto.fecha ? new Date(dto.fecha) : undefined,
          ubicacionId: dto.ubicacionId,
          subtotal: totales.subtotal,
          total: totales.total,
          observaciones:
            dto.observaciones !== undefined
              ? dto.observaciones?.trim() || null
              : undefined,
          numeroBodega:
            dto.numeroBodega !== undefined
              ? dto.numeroBodega?.trim() || null
              : undefined,
          ...(dto.detalles
            ? {
                detalles: {
                  create: lineas.map((linea) => ({
                    productoId: linea.productoId,
                    cantidad: linea.cantidad,
                    precioUnitario: linea.precioUnitario,
                    subtotal: linea.subtotal,
                  })),
                },
              }
            : {}),
        },
        select: notaCreditoProveedorSelect,
      });
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.MODIFICAR,
      entidad: EntidadActividad.NOTA_CREDITO,
      entidadId: updated.id,
      referencia: updated.numero,
      detalle: `Nota de crédito actualizada ${updated.numero} por ${Number(updated.total).toFixed(2)}`,
    });

    return mapNotaCreditoProveedor(updated);
  }

  async confirmar(id: string, userId?: string) {
    const nota = await this.findOne(id);

    if (nota.estado !== EstadoNotaCreditoProveedor.BORRADOR) {
      throw new ConflictException(
        'La nota de crédito ya fue confirmada o cancelada',
      );
    }

    if (nota.tipo !== TipoNotaCreditoProveedor.ENVASES) {
      throw new BadRequestException(
        'Solo las notas de crédito de envases pueden confirmarse en esta versión',
      );
    }

    if (!nota.ubicacionId) {
      throw new BadRequestException('La nota de crédito debe tener ubicación');
    }

    if (nota.detalles.length === 0) {
      throw new BadRequestException(
        'La nota de crédito debe tener al menos un detalle',
      );
    }

    const confirmada = await this.prisma.$transaction(async (tx) => {
      const notaDb = await tx.notaCreditoProveedor.update({
        where: { id },
        data: { estado: EstadoNotaCreditoProveedor.CONFIRMADA },
        select: notaCreditoProveedorSelect,
      });

      for (const detalle of notaDb.detalles) {
        if (!detalle.productoId) {
          continue;
        }

        await tx.producto.update({
          where: { id: detalle.productoId },
          data: { precioDeposito: detalle.precioUnitario },
        });
      }

      await tx.proveedor.update({
        where: { id: notaDb.proveedorId },
        data: { credito: { increment: notaDb.subtotal } },
      });

      return notaDb;
    });

    const mapped = mapNotaCreditoProveedor(confirmada);
    void this.alertInstantService.send(
      ALERTA_TIPOS.NC_CONFIRMADA,
      {
        numero: mapped.numero,
        proveedorNombre: mapped.proveedorNombre,
        subtotal: mapped.subtotal,
      },
      mapped.id,
    );

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.CONFIRMAR,
      entidad: EntidadActividad.NOTA_CREDITO,
      entidadId: mapped.id,
      referencia: mapped.numero,
      detalle: `Nota de crédito confirmada ${mapped.numero} por ${mapped.total.toFixed(2)}`,
    });

    return mapped;
  }

  async remove(id: string, userId?: string) {
    const nota = await this.findOne(id);

    if (nota.estado !== EstadoNotaCreditoProveedor.BORRADOR) {
      throw new ConflictException(
        'Solo se pueden eliminar notas de crédito en borrador',
      );
    }

    await this.prisma.notaCreditoProveedor.delete({ where: { id } });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.ELIMINAR,
      entidad: EntidadActividad.NOTA_CREDITO,
      entidadId: nota.id,
      referencia: nota.numero,
      detalle: `Nota de crédito eliminada ${nota.numero} por ${nota.total.toFixed(2)}`,
    });

    return { message: 'Nota de crédito eliminada correctamente' };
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

  private calcularTotales(
    lineas: Array<{
      cantidad: number;
      precioUnitario: number;
    }>,
  ) {
    return calcularTotalesNotaCredito(
      lineas,
      this.configService.get<number>('impuestos.iva', 22),
    );
  }

  private async buildLineasEnvases(detalles: NotaCreditoProveedorDetalleDto[]) {
    const productos = await this.prisma.producto.findMany({
      where: {
        id: { in: detalles.map((detalle) => detalle.productoId) },
        deletedAt: null,
        activo: true,
        presentacion: { in: PRESENTACIONES_ENVASES },
        categoria: { nombre: 'Botellas' },
      },
      select: {
        id: true,
        precioDeposito: true,
        linea: true,
        descripcion: true,
        presentacion: true,
        categoria: { select: { nombre: true } },
      },
    });

    const productoMap = new Map(productos.map((producto) => [producto.id, producto]));
    const iva = this.configService.get<number>('impuestos.iva', 22);
    const lineas: Array<{
      productoId: string;
      cantidad: number;
      precioUnitario: number;
      subtotal: number;
    }> = [];

    for (const detalle of detalles) {
      if (detalle.cantidad <= 0) {
        continue;
      }

      const producto = productoMap.get(detalle.productoId);

      if (!producto || !isCategoriaBotellas(producto.categoria?.nombre)) {
        throw new BadRequestException(
          `Producto de envase ${detalle.productoId} no válido`,
        );
      }

      const precioUnitario = Number(producto.precioDeposito ?? 0);

      if (precioUnitario <= 0) {
        throw new BadRequestException(
          `El producto ${buildNombreProducto(producto.linea, producto.descripcion, producto.presentacion)} no tiene precio depósito`,
        );
      }

      lineas.push({
        productoId: producto.id,
        cantidad: detalle.cantidad,
        precioUnitario,
        subtotal: calcularTotalesNotaCredito(
          [{ cantidad: detalle.cantidad, precioUnitario }],
          iva,
        ).lineas[0]?.subtotal ?? 0,
      });
    }

    return lineas;
  }

  private async generateNumero(tipo: TipoNotaCreditoProveedor): Promise<string> {
    const secuencia =
      tipo === TipoNotaCreditoProveedor.ENVASES
        ? TIPOS_SECUENCIA.NCE
        : tipo === TipoNotaCreditoProveedor.METAS
          ? TIPOS_SECUENCIA.NCM
          : TIPOS_SECUENCIA.NCML;

    return this.documentoSecuenciaService.siguienteNumero(secuencia);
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
}
