import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccionActividad,
  EntidadActividad,
  EstadoTransferencia,
  Prisma,
  TipoMovimientoStock,
} from '../generated/prisma/client';
import { ActividadLogService } from '../common/actividad-log.service';
import { isCategoriaBotellas } from '../categorias/categoria.constants';
import { withAudit } from '../common/audit.utils';
import { DocumentoSecuenciaService } from '../common/documento-secuencia.service';
import { TIPOS_SECUENCIA } from '../common/documento-secuencia.constants';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTransferenciaDto } from './dto/transferencia.dto';
import { mapTransferencia, transferenciaSelect } from './transferencias.mapper';

@Injectable()
export class TransferenciasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly actividadLog: ActividadLogService,
    private readonly documentoSecuenciaService: DocumentoSecuenciaService,
  ) {}

  async findAll() {
    const transferencias = await this.prisma.transferencia.findMany({
      select: transferenciaSelect,
      orderBy: [{ fecha: 'desc' }, { createdAt: 'desc' }],
    });

    return transferencias.map(mapTransferencia);
  }

  async create(dto: CreateTransferenciaDto, userId?: string) {
    if (dto.ubicacionOrigenId === dto.ubicacionDestinoId) {
      throw new BadRequestException(
        'La ubicación de origen y destino deben ser distintas',
      );
    }

    await this.ensureUbicacion(dto.ubicacionOrigenId);
    await this.ensureUbicacion(dto.ubicacionDestinoId);

    const lineas = await this.buildLineasMercaderia(dto.detalles);
    await this.ensureStockDisponible(
      dto.ubicacionOrigenId,
      lineas.map((linea) => ({
        productoId: linea.productoId,
        cantidad: linea.cantidad,
        productoNombre: linea.productoNombre,
      })),
    );

    const transferencia = await this.prisma.$transaction(async (tx) => {
      const numero = await this.documentoSecuenciaService.siguienteNumero(
        TIPOS_SECUENCIA.TRANSFERENCIA,
        tx,
      );

      const created = await tx.transferencia.create({
        data: {
          numero,
          ubicacionOrigenId: dto.ubicacionOrigenId,
          ubicacionDestinoId: dto.ubicacionDestinoId,
          fecha: new Date(dto.fecha),
          estado: EstadoTransferencia.CONFIRMADA,
          observaciones: dto.observaciones?.trim() || null,
          ...withAudit(userId),
          detalles: {
            create: lineas.map((linea) => ({
              productoId: linea.productoId,
              cantidadPresentacion: linea.cantidad,
              cantidadUnidadBase: linea.cantidad,
            })),
          },
        },
        select: transferenciaSelect,
      });

      for (const linea of lineas) {
        const cantidadNegativa = linea.cantidad.mul(-1);
        const motivo = `Transferencia ${numero}`;

        await tx.movimientoStock.create({
          data: {
            productoId: linea.productoId,
            ubicacionId: dto.ubicacionOrigenId,
            tipo: TipoMovimientoStock.TRANSFERENCIA,
            cantidad: cantidadNegativa,
            referenciaId: created.id,
            motivo,
            fecha: new Date(dto.fecha),
            ...(userId ? { createdById: userId } : {}),
          },
        });

        await tx.movimientoStock.create({
          data: {
            productoId: linea.productoId,
            ubicacionId: dto.ubicacionDestinoId,
            tipo: TipoMovimientoStock.TRANSFERENCIA,
            cantidad: linea.cantidad,
            referenciaId: created.id,
            motivo,
            fecha: new Date(dto.fecha),
            ...(userId ? { createdById: userId } : {}),
          },
        });
      }

      return created;
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.CREAR,
      entidad: EntidadActividad.TRANSFERENCIA,
      entidadId: transferencia.id,
      referencia: transferencia.numero,
      detalle: `Transferencia creada ${transferencia.numero}`,
    });

    return mapTransferencia(transferencia);
  }

  private async buildLineasMercaderia(
    detalles: CreateTransferenciaDto['detalles'],
  ): Promise<
    Array<{
      productoId: string;
      cantidad: Prisma.Decimal;
      productoNombre: string;
    }>
  > {
    const agrupados = new Map<string, number>();

    for (const detalle of detalles) {
      agrupados.set(
        detalle.productoId,
        (agrupados.get(detalle.productoId) ?? 0) + detalle.cantidad,
      );
    }

    const productoIds = [...agrupados.keys()];
    const productos = await this.prisma.producto.findMany({
      where: { id: { in: productoIds }, deletedAt: null, activo: true },
      select: {
        id: true,
        codigo: true,
        linea: true,
        descripcion: true,
        presentacion: true,
        categoria: { select: { nombre: true } },
      },
    });

    const productoMap = new Map(productos.map((producto) => [producto.id, producto]));
    const lineas: Array<{
      productoId: string;
      cantidad: Prisma.Decimal;
      productoNombre: string;
    }> = [];

    for (const [productoId, cantidad] of agrupados) {
      const producto = productoMap.get(productoId);

      if (!producto) {
        throw new NotFoundException(`Producto ${productoId} no encontrado`);
      }

      if (isCategoriaBotellas(producto.categoria?.nombre)) {
        throw new BadRequestException(
          `El producto "${producto.codigo}" es de categoría Botellas y no puede transferirse como mercadería`,
        );
      }

      const productoNombre =
        [producto.linea, producto.descripcion].filter(Boolean).join(' ') ||
        producto.codigo;

      lineas.push({
        productoId,
        cantidad: new Prisma.Decimal(cantidad),
        productoNombre,
      });
    }

    if (lineas.length === 0) {
      throw new BadRequestException(
        'Debe indicar al menos un producto de mercadería',
      );
    }

    return lineas;
  }

  private async ensureStockDisponible(
    ubicacionId: string,
    detalles: Array<{
      productoId: string;
      cantidad: Prisma.Decimal;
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
      const solicitado = Number(detalle.cantidad);

      if (disponible < solicitado) {
        throw new ConflictException(
          `Stock insuficiente para "${detalle.productoNombre}". Disponible: ${disponible}, solicitado: ${solicitado}`,
        );
      }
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
