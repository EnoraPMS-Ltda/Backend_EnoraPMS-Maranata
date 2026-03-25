import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RoomsService {
  constructor(private prisma: PrismaService) {}

  // Buscar todos os quartos com status de uma data específica
  async getRoomsByDate(date: string) {
    const rooms = await this.prisma.room.findMany({
      include: {
        statuses: {
          where: { date: new Date(date) }
        }
      },
      orderBy: { number: 'asc' }
    });
    return rooms;
  }

  // Atualizar o status de um quarto em uma data
  async updateRoomStatus(roomNumber: string, date: string, status: string) {
    const room = await this.prisma.room.findUnique({ where: { number: roomNumber } });
    if (!room) throw new Error('Room not found');

    const existingStatus = await this.prisma.roomStatus.findUnique({
      where: { roomId_date: { roomId: room.id, date: new Date(date) } }
    });

    if (existingStatus) {
      return this.prisma.roomStatus.update({
        where: { id: existingStatus.id },
        data: { status }
      });
    } else {
      return this.prisma.roomStatus.create({
        data: { roomId: room.id, date: new Date(date), status }
      });
    }
  }

  // Montar mapa de reservas de 7 dias a partir de uma data
  async getReservationMap(start: string) {
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(start);
      date.setDate(date.getDate() + i);
      return date.toISOString().split('T')[0];
    });

    const rooms = await this.prisma.room.findMany({
      include: {
        statuses: {
          where: { date: { in: days.map(d => new Date(d)) } }
        }
      },
      orderBy: { number: 'asc' }
    });

    return rooms.map(room => {
      const availability = {};
      days.forEach(day => {
        const statusObj = room.statuses.find(s => s.date.toISOString().split('T')[0] === day);
        availability[day] = statusObj ? statusObj.status : 'free';
      });
      return { room: room.number, availability };
    });
  }
}
