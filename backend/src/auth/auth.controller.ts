import { Body, Controller, Get, Post } from '@nestjs/common';
import { RolUsuario } from '../generated/prisma/client';
import { AuthService } from './auth.service';
import { CurrentUser, Public, Roles } from './decorators/auth.decorators';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import type { JwtPayload } from './interfaces/jwt-payload.interface';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Roles(RolUsuario.ADMIN)
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Get('me')
  getProfile(@CurrentUser() user: JwtPayload) {
    return this.authService.getProfile(user.sub);
  }
}
