import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { RegisterDto } from './auth.register.dto'; // DTO que valida o payload de cadastro

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  /**
   * Realiza a autenticação do usuário no sistema
   */
  async login(email: string, password: string) {
    // 1. Busca o usuário no banco
    const user = await this.prisma.usuario.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    // 2. Verifica se a senha confere com o hash do banco
    const isPasswordValid = await argon2.verify(user.senhaHash, password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    // 3. Monta o Payload do JWT (Sub é o ID do usuário)
    const tokenPayload = {
      sub: user.id, 
      role: user.perfil,
    };

    // 4. Retorna os dados do usuário logado e o token de acesso
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.nome,
        role: user.perfil,
      },
      access_token: this.jwtService.sign(tokenPayload),
    };
  }

  /**
   * Registra um novo usuário no sistema do hotel (Via endpoint ou script)
   */
  async register(data: RegisterDto) {
    // 1. Verifica se o e-mail já está cadastrado para evitar duplicidade
    const emailExists = await this.prisma.usuario.findUnique({
      where: { email: data.email },
    });

    if (emailExists) {
      throw new ConflictException('Este e-mail já está cadastrado no sistema.');
    }

    // 2. Faz o hash da senha usando argon2 de forma assíncrona
    const senhaHash = await argon2.hash(data.senha);

    // 3. Cria o registro no banco de dados mapeando para o modelo do Prisma
    const newUser = await this.prisma.usuario.create({
      data: {
        nome: data.nome,
        email: data.email,
        senhaHash,
        perfil: data.perfil, // Aceita: ADMINISTRADOR, GERENTE, SUPORTE_TI, COLABORADOR
      },
    });

    // 4. Retorna o usuário criado sem expor o hash da senha por motivos de segurança
    return {
      id: newUser.id,
      nome: newUser.nome,
      email: newUser.email,
      perfil: newUser.perfil,
    };
  }
}