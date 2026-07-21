import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators';
import { ROLES_MANAGE_USUARIOS } from '../auth/permissions';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto/usuario.dto';
import { UsuariosService } from './usuarios.service';

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Roles(...ROLES_MANAGE_USUARIOS)
  @Get()
  findAll() {
    return this.usuariosService.findAll();
  }

  @Roles(...ROLES_MANAGE_USUARIOS)
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usuariosService.findOne(id);
  }

  @Roles(...ROLES_MANAGE_USUARIOS)
  @Post()
  create(@Body() dto: CreateUsuarioDto, @CurrentUser() user: JwtPayload) {
    return this.usuariosService.create(dto, user.sub);
  }

  @Roles(...ROLES_MANAGE_USUARIOS)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUsuarioDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.usuariosService.update(id, dto, user.sub);
  }

  @Roles(...ROLES_MANAGE_USUARIOS)
  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.usuariosService.remove(id, user.sub);
  }
}
