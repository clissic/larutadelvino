import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';
import { clienteSelect, mapCliente } from './clientes.mapper';

@Injectable()
export class ClientesService {
  constructor(private readonly prisma: PrismaService) {}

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

  async create(dto: CreateClienteDto) {
    if (dto.rut) {
      await this.ensureRutDisponible(dto.rut);
    }

    const codigo = await this.generateCodigo();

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
      },
      select: clienteSelect,
    });

    return mapCliente(cliente);
  }

  async update(id: string, dto: UpdateClienteDto) {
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
        },
        select: clienteSelect,
      });

      return mapCliente(cliente);
    } catch (error) {
      this.handlePrismaError(error, id);
    }
  }

  async remove(id: string) {
    await this.findOne(id);

    await this.prisma.cliente.update({
      where: { id },
      data: { deletedAt: new Date(), activo: false },
    });

    return { message: 'Cliente eliminado correctamente' };
  }

  private async generateCodigo(): Promise<string> {
    const total = await this.prisma.cliente.count();
    return `CLI-${String(total + 1).padStart(4, '0')}`;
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
