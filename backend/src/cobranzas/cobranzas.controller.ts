import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { RolUsuario } from '../generated/prisma/client';
import { Roles } from '../auth/decorators/auth.decorators';
import { CobranzasService } from './cobranzas.service';
import { CreateCobranzaDto } from './dto/cobranza.dto';

@Controller('cobranzas')
export class CobranzasController {
  constructor(private readonly cobranzasService: CobranzasService) {}

  @Get()
  findAll(@Query('clienteId') clienteId?: string) {
    return this.cobranzasService.findAll(clienteId);
  }

  @Get('clientes')
  listClientes() {
    return this.cobranzasService.listClientes();
  }

  @Get('clientes/:clienteId/deuda')
  getClienteDeuda(@Param('clienteId', ParseUUIDPipe) clienteId: string) {
    return this.cobranzasService.getClienteDeuda(clienteId);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.cobranzasService.findOne(id);
  }

  @Roles(RolUsuario.ADMIN, RolUsuario.VENDEDOR)
  @Post()
  create(@Body() dto: CreateCobranzaDto) {
    return this.cobranzasService.create(dto);
  }
}
