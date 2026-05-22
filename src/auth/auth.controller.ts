import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './auth.register.dto'; // Importe o novo DTO

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() loginDto: any) {
    return this.authService.login(loginDto.email, loginDto.senha);
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED) // Retorna 201 Created para criação
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }
}