import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { RegisterDto } from './auth.register.dto'; // Importe o DTO criado

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    // ... Seu código de login atual se mantém igual
  }

  async register(data: RegisterDto) {
    // 1. Verifica se o e-mail já está cadastrado
    const emailExists = await this.prisma.usuario.findUnique({
      where: { email: data.email },
    });

    if (emailExists) {
      throw new ConflictException('Este e-mail já está em uso.');
    }

    // 2. Faz o hash da senha de forma segura
    const senhaHash = await argon2.hash(data.senha);

    // 3. Salva no banco de dados seguindo o seu Schema do Prisma
    const newUser = await this.prisma.usuario.create({
      data: {
        nome: data.nome,
        email: data.email,
        senhaHash,
        perfil: data.perfil,
      },
    });

    // 4. Retorna o usuário criado sem expor o hash da senha
    return {
      id: newUser.id,
      nome: newUser.nome,
      email: newUser.email,
      perfil: newUser.perfil,
    };
  }
}