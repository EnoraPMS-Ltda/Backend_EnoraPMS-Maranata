import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { RoomsModule } from './rooms/rooms.module';
import { GuestsModule } from './guests/guests.module'; // ← Adicionar
import { PrismaModule } from './prisma/prisma.module'; // ← Módulo Prisma
import { ThrottlerModule } from '@nestjs/throttler';   // ← Rate limiting

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot([{  // ← Configuração global do rate limiting
      ttl: 60000,
      limit: 10,
    }]),
    PrismaModule,    // ← Módulo global do Prisma
    AuthModule,
    RoomsModule,
    GuestsModule,    // ← Adicionar o módulo de hóspedes
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}