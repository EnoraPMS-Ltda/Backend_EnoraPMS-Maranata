import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SituacaoQuarto } from '@prisma/client';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

// Ativa o modo UTC restrito
dayjs.extend(utc);

@Injectable()
export class RoomsService {
  constructor(private prisma: PrismaService) {}

  // 1. Correção do Timezone: Strict UTC
  private parseDateUtc(date: string): Date {
    const parsedDate = dayjs.utc(date);

    const apenasData = date.split('T')[0];

    if (!parsedDate.isValid()) {
      throw new BadRequestException('Data fornecida é inválida.');
    }
    // Força a data para 00:00:00.000Z
    return new Date(`${apenasData}T00:00:00.000Z`);
  }

  async getRoomsByDate(date: string) {
    const targetDate = this.parseDateUtc(date);

    return this.prisma.quarto.findMany({
      include: {
        situacoes: {
          where: { data: { lte: targetDate } },
          orderBy: { data: 'desc' },
          take: 1,
        },
      },
      orderBy: { numero: 'asc' },
    });
  }

async updateRoomStatus(numeroQuarto: string, date: string, situacao: SituacaoQuarto) { // Tipado com Enum
    const room = await this.prisma.quarto.findUnique({ where: { numero: numeroQuarto } });
    if (!room) throw new BadRequestException('Quarto não encontrado');

    const targetDate = this.parseDateUtc(date);

    // 1. O ROLO COMPRESSOR INTELIGENTE (Atualizado com Enums em Maiúsculo)
    await this.prisma.statusQuarto.deleteMany({
      where: {
        quartoId: room.id,
        data: { gt: targetDate },
        situacao: { notIn: [SituacaoQuarto.RESERVADO, SituacaoQuarto.OCUPADO] }// Garante segurança contra deleção de reservas
      },
    });

    // 2. Cria ou Atualiza o status da data selecionada
    const existingStatus = await this.prisma.statusQuarto.findUnique({
      where: { quartoId_data: { quartoId: room.id, data: targetDate } },
    });

    if (existingStatus) {
      return this.prisma.statusQuarto.update({
        where: { id: existingStatus.id },
        data: { situacao }, 
      });
    }

    return this.prisma.statusQuarto.create({
      data: { quartoId: room.id, data: targetDate, situacao },
    });
  }

  // 2. Correção de Memória: Raw SQL + Window Function
  async getReservationMap(start: string) {
    const startDate = this.parseDateUtc(start);
    const endDate = dayjs.utc(startDate).add(6, 'day').toDate();

    // O PostgreSQL faz o trabalho pesado: cruza todos os quartos com os 7 dias,
    // e usa ROW_NUMBER para pegar exatamente a última situação válida de cada dia.
    const rawResults = await this.prisma.$queryRaw<
      Array<{ numero: string; dia: Date; situacao: string }>
    >`
      WITH Dias AS (
        SELECT generate_series(
          ${startDate}::date::timestamp,
          ${endDate}::date::timestamp,
          '1 day'::interval
        ) AS dia
      ),
      Base AS (
        SELECT
          q.numero,
          d.dia,
          sq.situacao,
          ROW_NUMBER() OVER(PARTITION BY q.id, d.dia ORDER BY sq.data DESC) as rn
        FROM "Quarto" q
        CROSS JOIN Dias d
        LEFT JOIN "StatusQuarto" sq
          ON sq."quartoId" = q.id AND sq.data <= d.dia
      )
      SELECT
        numero,
        dia,
        COALESCE(situacao, 'LIVRE') as situacao
      FROM Base
      WHERE rn = 1
      ORDER BY numero ASC, dia ASC;
    `;

    if (!rawResults || rawResults.length === 0) return [];

    // Reagrupa o resultado plano do SQL para a estrutura JSON esperada pelo Frontend
    const mapa = new Map<string, Record<string, string>>();

    for (const row of rawResults) {
      const isoDate = dayjs.utc(row.dia).format('YYYY-MM-DD');
      
      if (!mapa.has(row.numero)) {
        mapa.set(row.numero, {});
      }
      
      mapa.get(row.numero)![isoDate] = row.situacao;
    }

    // Retorna no formato exato que o seu React consome
    return Array.from(mapa.entries()).map(([room, availability]) => ({
      room,
      availability,
    }));
  }
}