import { Module } from '@nestjs/common';

import { APP_GUARD } from '@nestjs/core';

import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';

import { AppService } from './app.service';

import { AuthModule } from './auth/auth.module';

import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';

import { RolesGuard } from './auth/guards/roles.guard';

import configuration from './config/configuration';

import { ClientesModule } from './clientes/clientes.module';
import { CobranzasModule } from './cobranzas/cobranzas.module';
import { ComprasModule } from './compras/compras.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProductosModule } from './productos/productos.module';
import { StockModule } from './stock/stock.module';
import { VentasModule } from './ventas/ventas.module';



@Module({

  imports: [

    ConfigModule.forRoot({

      isGlobal: true,

      load: [configuration],

      envFilePath: '.env',

    }),

    PrismaModule,

    AuthModule,

    ProductosModule,

    ClientesModule,

    CobranzasModule,

    ComprasModule,

    StockModule,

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


