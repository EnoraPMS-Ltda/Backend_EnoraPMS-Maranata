import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';  
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module'; // ← Módulo Prisma
import { AuthModule } from './auth/auth.module'; // ← Módulo de autenticação
import { RoomsModule } from './rooms/rooms.module'; // ← Módulo de quartos
import { GuestsModule } from './guests/guests.module'; // ← Adicionar
import { ReservationsModule } from './reservations/reservation.module'; // ← Módulo de reservas
import { CheckModule } from './check/check.module'; // ← Módulo de check-in/check-out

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
    GuestsModule,
    ReservationsModule,
    CheckModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}