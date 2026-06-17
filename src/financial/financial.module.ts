import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FinancialController } from './financial.controller';
import { FinancialService } from './financial.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [FinancialController],
  providers: [FinancialService, PrismaService],
})
export class FinancialModule {}
