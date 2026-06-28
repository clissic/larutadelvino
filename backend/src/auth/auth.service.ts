import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RolUsuario } from '../generated/prisma/client';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/auth.dto';
import { AuthUser, JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user || !user.activo) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.password);

    if (!passwordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    return this.buildAuthResponse(user);
  }

  async getProfile(userId: string): Promise<AuthUser> {
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    return this.mapAuthUser(user);
  }

  private buildAuthResponse(user: {
    id: string;
    email: string;
    nombre: string;
    apellido: string;
    telefono: string | null;
    rol: RolUsuario;
  }) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      rol: user.rol,
    };

    return {
      accessToken: this.jwtService.sign(payload),
      user: this.mapAuthUser(user),
    };
  }

  private mapAuthUser(user: {
    id: string;
    email: string;
    nombre: string;
    apellido: string;
    telefono: string | null;
    rol: RolUsuario;
  }): AuthUser {
    return {
      id: user.id,
      email: user.email,
      nombre: user.nombre,
      apellido: user.apellido,
      telefono: user.telefono,
      nombreCompleto: `${user.nombre} ${user.apellido}`.trim(),
      rol: user.rol,
    };
  }
}
