import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

@Injectable()
export class RoomsService {
  constructor(private prisma: PrismaService) {}

  private parseDateUtc(date: string): Date {
    const parsedDate = dayjs.utc(date);
    const apenasData = date.split('T')[0];

    if (!parsedDate.isValid()) {
      throw new BadRequestException('Data fornecida é inválida.');
    }
    return new Date(`${apenasData}T00:00:00.000Z`);
  }

  // Obter o mapa de um único dia reaproveitando o motor central
  async getRoomsByDate(date: string) {
    return this.getReservationMap(date, 1);
  }

  async getQuartosSimples() {
    return this.prisma.quarto.findMany({
      select: { id: true, numero: true },
      orderBy: { numero: 'asc' }
    });
  }

  // O motor analítico: Single Source of Truth
  async getReservationMap(start: string, days: number = 7) {
    const startDate = this.parseDateUtc(start);
    const endDate = dayjs.utc(startDate).add(days, 'day').toDate();

    // O PostgreSQL constrói a grelha de calendário e verifica as tabelas operacionais
    const rawResults = await this.prisma.$queryRaw<
      Array<{ numero: string; dia: Date; situacao: string }>
    >`
      WITH Dias AS (
        SELECT generate_series(
          ${startDate}::date,
          ${endDate}::date,
          '1 day'::interval
        )::date AS dia
      ),
      Base AS (
        SELECT
          q.numero,
          d.dia,
          (
            CASE
              -- 1. OCUPADO (Prioridade 1): Nunca é sobrescrito por nada.
              WHEN EXISTS (
                SELECT 1 FROM "Reserva" r 
                WHERE r."quartoId" = q.id 
                AND r.situacao = 'EM_ANDAMENTO' 
                AND d.dia >= (r."dataEntrada" AT TIME ZONE 'UTC')::date 
                AND d.dia < (r."dataSaida" AT TIME ZONE 'UTC')::date
              ) THEN 'OCUPADO'
              
              -- 2. RESERVADO (Prioridade 2): Reserva garantida no futuro. Não é sobrescrito por Manutenção/Limpeza.
              WHEN EXISTS (
                SELECT 1 FROM "Reserva" r 
                WHERE r."quartoId" = q.id 
                AND r.situacao = 'CRIADA' 
                AND d.dia >= (r."dataEntrada" AT TIME ZONE 'UTC')::date 
                AND d.dia < (r."dataSaida" AT TIME ZONE 'UTC')::date
              ) THEN 'RESERVADO'
              
              -- 3. MANUTENÇÃO (Prioridade 3): Se colidir com Limpeza, a Manutenção vence.
              -- Segue infinitamente (<= d.dia) para o futuro até o status deixar de ser ABERTO/ANDAMENTO.
              WHEN EXISTS (
                SELECT 1 FROM "Manutencao" m 
                WHERE m."quartoId" = q.id 
                AND m.status IN ('EM_ABERTO', 'EM_ANDAMENTO') 
                AND (m."criadoEm" AT TIME ZONE 'UTC')::date <= d.dia
              ) THEN 'MANUTENCAO'
              
              -- 4. LIMPEZA (Prioridade 4): Só aparece se não houver Hóspede, Reserva ou Manutenção.
              -- Segue infinitamente (<= d.dia) para o futuro até a camareira concluir a tarefa.
              WHEN EXISTS (
                SELECT 1 FROM "Governanca" g 
                WHERE g."quartoId" = q.id 
                AND g.status IN ('PENDENTE', 'EM_ANDAMENTO') 
                AND (g."dataPrevista" AT TIME ZONE 'UTC')::date <= d.dia
              ) THEN 'LIMPEZA'
              
              -- 5. LIVRE: O quarto sobreviveu a todas as validações acima.
              ELSE 'LIVRE'
            END
          ) as situacao
        FROM "Quarto" q
        CROSS JOIN Dias d
      )
      SELECT numero, dia, situacao FROM Base
      ORDER BY numero ASC, dia ASC;
    `;

    if (!rawResults || rawResults.length === 0) return [];

    // Transformação dos dados para a estrutura JSON esperada pelo ecrã do React
    const mapa = new Map<string, Record<string, string>>();

    for (const row of rawResults) {
      const isoDate = dayjs.utc(row.dia).format('YYYY-MM-DD');
      
      if (!mapa.has(row.numero)) {
        mapa.set(row.numero, {});
      }
      
      mapa.get(row.numero)![isoDate] = row.situacao;
    }

    return Array.from(mapa.entries()).map(([room, availability]) => ({
      room,
      availability,
    }));
  }
}