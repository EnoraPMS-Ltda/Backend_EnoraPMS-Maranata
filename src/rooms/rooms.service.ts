import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RoomsService {
  constructor(private prisma: PrismaService) {}

  private parseDateUtc(date: string): Date {
    // Espera YYYY-MM-DD. Normaliza para UTC 00:00:00.000Z para evitar problemas de timezone.
    // Se vier outro formato, delega para Date.
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return new Date(`${date}T00:00:00.000Z`);
    return new Date(date);
  }

  // Buscar todos os quartos com status efetivo de uma data específica
  // (último status com data <= a data pedida)
  async getRoomsByDate(date: string) {
    const targetDate = this.parseDateUtc(date);

    const rooms = await this.prisma.room.findMany({
      include: {
        statuses: {
          where: {
            date: { lte: targetDate }
          },
          orderBy: { date: 'desc' },
          take: 1
        }
      },
      orderBy: { number: 'asc' }
    });

    return rooms;
  }

  // Atualizar o status de um quarto em uma data
  // Regra: este status passa a valer a partir desta data em diante (o que agora será refletido ao buscar "último <= data")
  async updateRoomStatus(roomNumber: string, date: string, status: string) {
    const room = await this.prisma.room.findUnique({ where: { number: roomNumber } });
    if (!room) throw new Error('Room not found');

    const targetDate = this.parseDateUtc(date);

    const existingStatus = await this.prisma.roomStatus.findUnique({
      where: { roomId_date: { roomId: room.id, date: targetDate } }
    });

    if (existingStatus) {
      return this.prisma.roomStatus.update({
        where: { id: existingStatus.id },
        data: { status }
      });
    }

    return this.prisma.roomStatus.create({
      data: { roomId: room.id, date: targetDate, status }
    });
  }

  // Montar mapa de reservas (status efetivo) de 7 dias a partir de uma data
  async getReservationMap(start: string) {
    const startDateUtc = this.parseDateUtc(start);

    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startDateUtc);
      d.setUTCDate(d.getUTCDate() + i);
      return {
        date: d,
        iso: d.toISOString().split('T')[0]
      };
    });

    const endDate = days[days.length - 1]?.date ?? startDateUtc;

    const rooms = await this.prisma.room.findMany({
      select: { id: true, number: true },
      orderBy: { number: 'asc' }
    });

    if (rooms.length === 0) return [];

    const roomIds = rooms.map((r) => r.id);

    // Busca todos os status até o fim do período para então calcular o "último <= dia" em memória
    const statuses = await this.prisma.roomStatus.findMany({
      where: {
        roomId: { in: roomIds },
        date: { lte: endDate }
      },
      orderBy: [{ roomId: 'asc' }, { date: 'asc' }]
    });

    const statusesByRoomId = new Map<number, { date: Date; status: string }[]>();
    for (const st of statuses) {
      const list = statusesByRoomId.get(st.roomId) ?? [];
      list.push({ date: st.date, status: st.status });
      statusesByRoomId.set(st.roomId, list);
    }

    return rooms.map((room) => {
      const availability: Record<string, string> = {};

      const roomStatuses = statusesByRoomId.get(room.id) ?? [];
      let pointer = -1;

      for (const day of days) {
        while (pointer + 1 < roomStatuses.length && roomStatuses[pointer + 1].date <= day.date) {
          pointer++;
        }

        availability[day.iso] = pointer >= 0 ? roomStatuses[pointer].status : 'free';
      }

      return { room: room.number, availability };
    });
  }
}
