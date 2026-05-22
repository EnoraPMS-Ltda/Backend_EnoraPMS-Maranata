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
  origin: [
    'https://enorapms.hotelmaranatampu.com.br',
    'http://localhost:5173',
    'http://localhost:5500',
    'http://127.0.0.1:5500'
  ],
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS', // Certifique-se de incluir OPTIONS aqui
  credentials: true,
  allowedHeaders: 'Content-Type, Accept, Authorization, X-Requested-With',
  preflightContinue: false,
  optionsSuccessStatus: 204, // Responde requisições OPTIONS com status 204 (sem conteúdo)
});

  // 🚨 CORREÇÃO: A Railway define a porta dinamicamente através da variável de ambiente PORT.
  // Se deixar fixo em 3000, o deploy pode dar erro de "Health Check".
  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();