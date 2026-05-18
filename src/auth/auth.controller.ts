import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './auth.security.dto';

@Controller('auth')
export class AuthController {

  constructor(private authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK) // Correção Adicional: O NestJS retorna 201 Created por padrão no @Post, mas um Login é 200 OK.
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(
      loginDto.email,
      loginDto.senha // Agora temos garantia de que isso tem no máximo 64 caracteres
    );
  }
}