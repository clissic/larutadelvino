import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProveedorDto } from './dto/create-proveedor.dto';
import { UpdateProveedorDto } from './dto/update-proveedor.dto';
import { mapProveedor, proveedorSelect } from './proveedores.mapper';

@Injectable()
export class ProveedoresService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const proveedores = await this.prisma.proveedor.findMany({
      where: { deletedAt: null },
      select: proveedorSelect,
      orderBy: { razonSocial: 'asc' },
    });

    return proveedores.map(mapProveedor);
  }

  async findOne(id: string) {
    const proveedor = await this.prisma.proveedor.findFirst({
      where: { id, deletedAt: null },
      select: proveedorSelect,
    });

    if (!proveedor) {
      throw new NotFoundException(`Proveedor ${id} no encontrado`);
    }

    return mapProveedor(proveedor);
  }

  async create(dto: CreateProveedorDto) {
    if (dto.rut) {
      await this.ensureRutDisponible(dto.rut);
    }

    const codigo = await this.generateCodigo();

    const proveedor = await this.prisma.proveedor.create({
      data: {
        codigo,
        razonSocial: dto.razonSocial.trim(),
        tipo: dto.tipo,
        documento: dto.rut?.trim() || null,
        direccion: dto.direccion?.trim() || null,
        telefono: dto.telefono?.trim() || null,
        email: dto.email?.trim() || null,
      },
      select: proveedorSelect,
    });

    return mapProveedor(proveedor);
  }

  async update(id: string, dto: UpdateProveedorDto) {
    await this.findOne(id);

    if (dto.rut) {
      await this.ensureRutDisponible(dto.rut, id);
    }

    try {
      const proveedor = await this.prisma.proveedor.update({
        where: { id },
        data: {
          razonSocial: dto.razonSocial?.trim(),
          tipo: dto.tipo,
          documento:
            dto.rut !== undefined ? dto.rut?.trim() || null : undefined,
          direccion:
            dto.direccion !== undefined
              ? dto.direccion?.trim() || null
              : undefined,
          telefono:
            dto.telefono !== undefined ? dto.telefono?.trim() || null : undefined,
          email: dto.email !== undefined ? dto.email?.trim() || null : undefined,
        },
        select: proveedorSelect,
      });

      return mapProveedor(proveedor);
    } catch (error) {
      this.handlePrismaError(error, id);
    }
  }

  async remove(id: string) {
    await this.findOne(id);

    await this.prisma.proveedor.update({
      where: { id },
      data: { deletedAt: new Date(), activo: false },
    });

    return { message: 'Proveedor eliminado correctamente' };
  }

  private async generateCodigo(): Promise<string> {
    const total = await this.prisma.proveedor.count();
    return `PROV-${String(total + 1).padStart(4, '0')}`;
  }

  private async ensureRutDisponible(
    rut: string,
    excludeId?: string,
  ): Promise<void> {
    const existente = await this.prisma.proveedor.findFirst({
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
      throw new NotFoundException(`Proveedor ${id} no encontrado`);
    }

    throw error;
  }
}
