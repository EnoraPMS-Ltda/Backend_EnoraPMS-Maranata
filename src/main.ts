// Comentado talvez precise
/** import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap(); 
*/
/*
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

// 1. Importação do ValidationPipe (Vem do NestJS)
import { ValidationPipe } from '@nestjs/common'; 

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Ativando o ValidationPipe globalmente
  app.useGlobalPipes(new ValidationPipe());

  await app.listen(3000);
}
bootstrap();*/

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common'; 

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Ativando o ValidationPipe globalmente com regras rígidas
  app.useGlobalPipes(new ValidationPipe({ 
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  })); 

  // Prefixo global para as rotas da API (ex: /v1/auth/login)
  app.setGlobalPrefix('v1'); 

  // Configuração do CORS
  app.enableCors({
    origin: true, // Permite qualquer origem dinamicamente (ótimo para testes)
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    allowedHeaders: 'Content-Type, Accept, Authorization',
  });

  // 🚨 CORREÇÃO: A Railway define a porta dinamicamente através da variável de ambiente PORT.
  // Se deixar fixo em 3000, o deploy pode dar erro de "Health Check".
  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();