import { Controller, Get, Patch, Param, Query, Body } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { UpdateRoomStatusDto } from './room.date.dto';

@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  // GET /rooms?date=YYYY-MM-DD
  @Get()
  async getRooms(@Query('date') date: string) {
    return this.roomsService.getRoomsByDate(date); // Puxa os quartos e seus status para a data especificada
  }

  // PATCH /rooms/:number
  @Patch(':number')
  async updateRoom(
    @Param('number') number: string,
    @Body() body: UpdateRoomStatusDto
  ) {
    return this.roomsService.updateRoomStatus(number, body.data, body.situacao);
  }

  // GET /rooms/reservation-map?start=YYYY-MM-DD
  @Get('reservation-map')
  async getReservationMap(@Query('start') start: string) {
    return this.roomsService.getReservationMap(start);
  }
}
