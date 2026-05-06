import { Module } from '@nestjs/common';
import { GuestsController } from './guests.controller';
import { GuestsService } from './guests.service';
import { ThrottlerModule } from '@nestjs/throttler';

@Module({
  imports: [ThrottlerModule],
  controllers: [GuestsController],
  providers: [GuestsService],
})
export class GuestsModule {}