import { Injectable } from '@nestjs/common';
import { Prisma, RolUsuario, Usuario } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type SafeUsuario = Omit<Usuario, 'password'>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<Usuario | null> {
    return this.prisma.usuario.findFirst({
      where: {
        email: email.trim().toLowerCase(),
        deletedAt: null,
      },
    });
  }

  async findById(id: string): Promise<SafeUsuario | null> {
    return this.prisma.usuario.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      select: this.safeSelect(),
    });
  }

  private safeSelect(): Prisma.UsuarioSelect {
    return {
      id: true,
      email: true,
      nombre: true,
      apellido: true,
      telefono: true,
      rol: true,
      activo: true,
      createdAt: true,
      updatedAt: true,
      deletedAt: true,
    };
  }
}
