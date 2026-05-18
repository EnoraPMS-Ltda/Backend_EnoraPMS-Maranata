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

  // Ativando o ValidationPipe globalmente
  app.useGlobalPipes(new ValidationPipe({ 
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  })); 

  app.setGlobalPrefix('api/v1'); // Prefixo global

  app.enableCors({
    origin: true, //"http://localhost:5173", // Abrir para origens especificas
    credentials: true,
  });

  await app.listen(3000);

}

bootstrap();