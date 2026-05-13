import { Module } from '@nestjs/common';
import { ReservationsController } from './reservation.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ReservationsController],
})
export class ReservationsModule {}