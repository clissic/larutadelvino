import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AccionActividad, EntidadActividad } from '../generated/prisma/client';
import { ActividadLogService } from '../common/actividad-log.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto/usuario.dto';
import { mapUsuario, usuarioSelect } from './usuarios.mapper';

@Injectable()
export class UsuariosService {
  private readonly saltRounds = 10;

  constructor(
    private readonly prisma: PrismaService,
    private readonly actividadLog: ActividadLogService,
  ) {}

  async findAll() {
    const usuarios = await this.prisma.usuario.findMany({
      where: { deletedAt: null },
      select: usuarioSelect,
      orderBy: [{ apellido: 'asc' }, { nombre: 'asc' }],
    });

    return usuarios.map(mapUsuario);
  }

  async findOne(id: string) {
    const usuario = await this.prisma.usuario.findFirst({
      where: { id, deletedAt: null },
      select: usuarioSelect,
    });

    if (!usuario) {
      throw new NotFoundException(`Usuario ${id} no encontrado`);
    }

    return mapUsuario(usuario);
  }

  async create(dto: CreateUsuarioDto, actorUserId?: string) {
    await this.ensureEmailDisponible(dto.email);

    const passwordHash = await bcrypt.hash(dto.password, this.saltRounds);

    const usuario = await this.prisma.usuario.create({
      data: {
        email: dto.email.trim().toLowerCase(),
        password: passwordHash,
        nombre: dto.nombre.trim(),
        apellido: dto.apellido.trim(),
        telefono: dto.telefono?.trim() || null,
        rol: dto.rol,
      },
      select: usuarioSelect,
    });

    void this.actividadLog.registrarDesdeUsuario(actorUserId, {
      accion: AccionActividad.CREAR,
      entidad: EntidadActividad.USUARIO,
      entidadId: usuario.id,
      referencia: usuario.email,
      detalle: `Usuario creado: ${usuario.nombre} ${usuario.apellido} (${usuario.rol})`,
    });

    return mapUsuario(usuario);
  }

  async update(id: string, dto: UpdateUsuarioDto, currentUserId: string) {
    const existente = await this.prisma.usuario.findFirst({
      where: { id, deletedAt: null },
      select: { rol: true },
    });

    if (!existente) {
      throw new NotFoundException(`Usuario ${id} no encontrado`);
    }

    if (dto.email) {
      await this.ensureEmailDisponible(dto.email, id);
    }

    if (id === currentUserId) {
      if (dto.activo === false) {
        throw new BadRequestException('No podés desactivar tu propio usuario');
      }

      if (dto.rol !== undefined && dto.rol !== existente.rol) {
        throw new BadRequestException('No podés cambiar tu propio rol');
      }
    }

    const data: Parameters<typeof this.prisma.usuario.update>[0]['data'] = {
      email: dto.email?.trim().toLowerCase(),
      nombre: dto.nombre?.trim(),
      apellido: dto.apellido?.trim(),
      telefono:
        dto.telefono !== undefined ? dto.telefono?.trim() || null : undefined,
      rol: dto.rol,
      activo: dto.activo,
    };

    if (dto.password) {
      data.password = await bcrypt.hash(dto.password, this.saltRounds);
    }

    const usuario = await this.prisma.usuario.update({
      where: { id },
      data,
      select: usuarioSelect,
    });

    void this.actividadLog.registrarDesdeUsuario(currentUserId, {
      accion: AccionActividad.MODIFICAR,
      entidad: EntidadActividad.USUARIO,
      entidadId: usuario.id,
      referencia: usuario.email,
      detalle: `Usuario actualizado: ${usuario.nombre} ${usuario.apellido} (${usuario.rol})`,
    });

    if (dto.password) {
      void this.actividadLog.registrarDesdeUsuario(currentUserId, {
        accion: AccionActividad.MODIFICAR,
        entidad: EntidadActividad.USUARIO,
        entidadId: usuario.id,
        referencia: usuario.email,
        detalle: `Se actualizo la contraseña del usuario ${usuario.email}`,
      });
    }

    return mapUsuario(usuario);
  }

  async remove(id: string, currentUserId: string) {
    if (id === currentUserId) {
      throw new BadRequestException('No podés eliminar tu propio usuario');
    }

    await this.findOne(id);

    const usuario = await this.prisma.usuario.update({
      where: { id },
      data: {
        activo: false,
        deletedAt: new Date(),
      },
      select: {
        id: true,
        email: true,
        nombre: true,
        apellido: true,
      },
    });

    void this.actividadLog.registrarDesdeUsuario(currentUserId, {
      accion: AccionActividad.ELIMINAR,
      entidad: EntidadActividad.USUARIO,
      entidadId: usuario.id,
      referencia: usuario.email,
      detalle: `Usuario eliminado: ${usuario.nombre} ${usuario.apellido}`,
    });
  }

  private async ensureEmailDisponible(email: string, excludeId?: string) {
    const existente = await this.prisma.usuario.findFirst({
      where: {
        email: email.trim().toLowerCase(),
        deletedAt: null,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (existente) {
      throw new ConflictException('El email ya está registrado');
    }
  }
}
