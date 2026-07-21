import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccionActividad,
  EntidadActividad,
  Prisma,
} from '../generated/prisma/client';
import { ActividadLogService } from '../common/actividad-log.service';
import { withAudit, withUpdatedBy } from '../common/audit.utils';
import { DocumentoSecuenciaService } from '../common/documento-secuencia.service';
import { TIPOS_SECUENCIA } from '../common/documento-secuencia.constants';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';
import { clienteSelect, mapCliente } from './clientes.mapper';

@Injectable()
export class ClientesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly documentoSecuenciaService: DocumentoSecuenciaService,
    private readonly actividadLog: ActividadLogService,
  ) {}

  async findAll() {
    const clientes = await this.prisma.cliente.findMany({
      where: { deletedAt: null },
      select: clienteSelect,
      orderBy: { razonSocial: 'asc' },
    });

    return clientes.map(mapCliente);
  }

  async findOne(id: string) {
    const cliente = await this.prisma.cliente.findFirst({
      where: { id, deletedAt: null },
      select: clienteSelect,
    });

    if (!cliente) {
      throw new NotFoundException(`Cliente ${id} no encontrado`);
    }

    return mapCliente(cliente);
  }

  async create(dto: CreateClienteDto, userId?: string) {
    if (dto.rut) {
      await this.ensureRutDisponible(dto.rut);
    }

    const codigo = await this.documentoSecuenciaService.siguienteNumero(
      TIPOS_SECUENCIA.CLIENTE,
    );

    const cliente = await this.prisma.cliente.create({
      data: {
        codigo,
        razonSocial: dto.razonSocial.trim(),
        nombreFantasia: dto.nombreComercial?.trim() || null,
        documento: dto.rut?.trim() || null,
        direccion: dto.direccion?.trim() || null,
        telefono: dto.telefono?.trim() || null,
        email: dto.email?.trim() || null,
        limiteCredito: dto.limiteCredito ?? null,
        observaciones: dto.observaciones?.trim() || null,
        ...withAudit(userId),
      },
      select: clienteSelect,
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.CREAR,
      entidad: EntidadActividad.CLIENTE,
      entidadId: cliente.id,
      referencia: cliente.codigo,
      detalle: `Cliente creado: ${cliente.codigo} - ${cliente.razonSocial}`,
    });

    return mapCliente(cliente);
  }

  async update(id: string, dto: UpdateClienteDto, userId?: string) {
    await this.findOne(id);

    if (dto.rut) {
      await this.ensureRutDisponible(dto.rut, id);
    }

    try {
      const cliente = await this.prisma.cliente.update({
        where: { id },
        data: {
          razonSocial: dto.razonSocial?.trim(),
          nombreFantasia:
            dto.nombreComercial !== undefined
              ? dto.nombreComercial?.trim() || null
              : undefined,
          documento:
            dto.rut !== undefined ? dto.rut?.trim() || null : undefined,
          direccion:
            dto.direccion !== undefined
              ? dto.direccion?.trim() || null
              : undefined,
          telefono:
            dto.telefono !== undefined ? dto.telefono?.trim() || null : undefined,
          email: dto.email !== undefined ? dto.email?.trim() || null : undefined,
          limiteCredito: dto.limiteCredito,
          observaciones:
            dto.observaciones !== undefined
              ? dto.observaciones?.trim() || null
              : undefined,
          ...withUpdatedBy(userId),
        },
        select: clienteSelect,
      });

      void this.actividadLog.registrarDesdeUsuario(userId, {
        accion: AccionActividad.MODIFICAR,
        entidad: EntidadActividad.CLIENTE,
        entidadId: cliente.id,
        referencia: cliente.codigo,
        detalle: `Cliente actualizado: ${cliente.codigo} - ${cliente.razonSocial}`,
      });

      return mapCliente(cliente);
    } catch (error) {
      this.handlePrismaError(error, id);
    }
  }

  async remove(id: string, userId?: string) {
    const cliente = await this.findOne(id);

    await this.prisma.cliente.update({
      where: { id },
      data: { deletedAt: new Date(), activo: false },
    });

    void this.actividadLog.registrarDesdeUsuario(userId, {
      accion: AccionActividad.ELIMINAR,
      entidad: EntidadActividad.CLIENTE,
      entidadId: cliente.id,
      referencia: cliente.codigo,
      detalle: `Cliente eliminado: ${cliente.codigo} - ${cliente.razonSocial}`,
    });

    return { message: 'Cliente eliminado correctamente' };
  }

  private async ensureRutDisponible(
    rut: string,
    excludeId?: string,
  ): Promise<void> {
    const existente = await this.prisma.cliente.findFirst({
      where: {
        documento: rut.trim(),
        deletedAt: null,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
    });

    if (existente) {
      throw new ConflictException(`El RUT "${rut}" ya está registrado`);
    }
  }

  private handlePrismaError(error: unknown, id: string): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new NotFoundException(`Cliente ${id} no encontrado`);
    }

    throw error;
  }
}
