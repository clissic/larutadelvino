import { Module } from '@nestjs/common';

import { APP_GUARD } from '@nestjs/core';

import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';

import { AppController } from './app.controller';

import { AppService } from './app.service';

import { AuthModule } from './auth/auth.module';

import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';

import { RolesGuard } from './auth/guards/roles.guard';

import configuration from './config/configuration';

import { CajaModule } from './caja/caja.module';
import { CategoriasModule } from './categorias/categorias.module';
import { ClientesModule } from './clientes/clientes.module';
import { CobranzasModule } from './cobranzas/cobranzas.module';
import { ComprasModule } from './compras/compras.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { NotasCreditoProveedorModule } from './notas-credito-proveedor/notas-credito-proveedor.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProductosModule } from './productos/productos.module';
import { ProveedoresModule } from './proveedores/proveedores.module';
import { StockModule } from './stock/stock.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { VentasModule } from './ventas/ventas.module';



@Module({

  imports: [

    ConfigModule.forRoot({

      isGlobal: true,

      load: [configuration],

      envFilePath: '.env',

    }),

    ScheduleModule.forRoot(),

    PrismaModule,

    AuthModule,

    ProductosModule,

    CategoriasModule,

    ClientesModule,

    ProveedoresModule,

    CobranzasModule,

    CajaModule,

    ComprasModule,

    NotasCreditoProveedorModule,

    DashboardModule,

    StockModule,

    UsuariosModule,

    VentasModule,

  ],

  controllers: [AppController],

  providers: [

    AppService,

    {

      provide: APP_GUARD,

      useClass: JwtAuthGuard,

    },

    {

      provide: APP_GUARD,

      useClass: RolesGuard,

    },

  ],

})

export class AppModule {}


