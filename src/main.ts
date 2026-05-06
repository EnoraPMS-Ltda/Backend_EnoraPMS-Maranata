// Comentado talvez precise
/** import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap(); 


import { ValidationPipe } from '@nestjs/common';
import { GlobalExceptionFilter } from './common/filters';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());
  
  await app.listen(3000);
}
bootstrap();*/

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
bootstrap();