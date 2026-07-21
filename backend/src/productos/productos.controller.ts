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
import { Roles, CurrentUser } from '../auth/decorators/auth.decorators';
import { ROLES_WRITE_CATALOGO } from '../auth/permissions';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { ProductosService } from './productos.service';

@Controller('productos')
export class ProductosController {
  constructor(private readonly productosService: ProductosService) {}

  @Get()
  findAll() {
    return this.productosService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.productosService.findOne(id);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Post()
  create(
    @Body() dto: CreateProductoDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.productosService.create(dto, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductoDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.productosService.update(id, dto, user.sub);
  }

  @Roles(...ROLES_WRITE_CATALOGO)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.productosService.remove(id);
  }
}
