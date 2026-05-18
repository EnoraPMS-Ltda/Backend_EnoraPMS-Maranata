import {
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CheckService } from './check.service';

@Controller('check')
export class CheckController {
  constructor(private readonly checkService: CheckService) {}

  // Transições individuais (mantidas como estavam)
  @Post('pre/:hospedeId')
  preCheckin(@Param('hospedeId') hospedeId: string) {
    return this.checkService.preCheckin(hospedeId);
  }

  @Post('in/:hospedeId')
  checkin(@Param('hospedeId') hospedeId: string) {
    return this.checkService.checkin(hospedeId);
  }

  @Post('out/:hospedeId')
  checkout(@Param('hospedeId') hospedeId: string) {
    return this.checkService.checkout(hospedeId);
  }

  @Post('noshow/:hospedeId')
  noShow(@Param('hospedeId') hospedeId: string) {
    return this.checkService.noShow(hospedeId);
  }

  // Status de um hóspede específico
  @Get('hospede/:hospedeId')
  getHospedeStatus(@Param('hospedeId') hospedeId: string) {
    return this.checkService.getHospedeStatus(hospedeId);
  }

  // NOVOS ENDPOINTS BFF
  @Get('search-guests')
  searchGuests(@Query('q') query: string) {
    return this.checkService.searchGuests(query);
  }

  @Get('atrasos')
  getAtrasos() {
    return this.checkService.getAtrasos();
  }
}