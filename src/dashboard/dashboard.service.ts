import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import 'dayjs/locale/pt-br';

dayjs.extend(utc);
dayjs.locale('pt-br');

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getSummary() {
    // 1. Blindagem de Fuso Horário (Garante que os limites de tempo são absolutos)
    const todayStr = dayjs().format('YYYY-MM-DD');
    const startOfToday = new Date(`${todayStr}T00:00:00.000Z`);
    const endOfToday = new Date(`${todayStr}T23:59:59.999Z`);

    // 2. STATS: Consultas paralelas
    const [
      totalQuartos,
      ocupados,
      entradasHoje,
      saidasHoje,
      pendencias,
      emLimpeza
    ] = await Promise.all([
      this.prisma.quarto.count(),
      this.prisma.reserva.count({ where: { situacao: 'EM_ANDAMENTO' } }),
      this.prisma.reserva.count({
        where: { 
          dataEntrada: { gte: startOfToday, lte: endOfToday }, 
          situacao: { notIn: ['CANCELADA', 'NOSHOW'] } 
        }
      }),
      this.prisma.reserva.count({
        where: { 
          OR: [
            // Cobre as saídas programadas para hoje
            { dataSaida: { gte: startOfToday, lte: endOfToday } },
            // Cobre os Check-outs REAIS feitos hoje (mesmo que tenham saído antes da data)
            { situacao: 'CONCLUIDA', atualizadoEm: { gte: startOfToday, lte: endOfToday } }
          ],
          situacao: { notIn: ['CANCELADA', 'NOSHOW'] }
        }
      }),
      this.prisma.reserva.count({
        // Pendências: Deveriam entrar hoje ou antes, mas não fizeram check-in
        where: { situacao: 'CRIADA', dataEntrada: { lte: endOfToday } }
      }),
      this.prisma.governanca.count({
        // Cobre tarefas pendentes ou em andamento baseadas em limites absolutos
        where: { 
          dataPrevista: { gte: startOfToday, lte: endOfToday }, 
          status: { in: ['PENDENTE', 'EM_ANDAMENTO'] } 
        }
      })
    ]);

    const livres = Math.max(0, totalQuartos - ocupados);
    const taxaOcupacao = totalQuartos > 0 ? Math.round((ocupados / totalQuartos) * 100) : 0;

    // 3. MOVIMENTAÇÕES RECENTES
    const rawMovimentacoes = await this.prisma.reserva.findMany({
      take: 5,
      orderBy: { atualizadoEm: 'desc' },
      include: {
        quarto: true,
        hospedes: { include: { hospede: true }, take: 1 }
      }
    });

    // 4. PREVISÃO SEMANAL BLINDADA
    const labelsGrafico: string[] = []; 
    const dadosGrafico: number[] = [];

    for (let i = 0; i < 7; i++) {
      // O utc() garante que o fuso horário da máquina não "puxe" o dia para trás
      const diaAlvo = dayjs.utc(startOfToday).add(i, 'day');
      labelsGrafico.push(diaAlvo.format('ddd')); 
      
      const diaStart = diaAlvo.toDate();
      const diaEnd = diaAlvo.endOf('day').toDate();

      const ocupacaoNoDia = await this.prisma.reserva.count({
        where: {
          situacao: { in: ['CRIADA', 'EM_ANDAMENTO'] },
          dataEntrada: { lte: diaEnd },
          dataSaida: { gt: diaStart } // Hóspede dorme na noite de diaStart
        }
      });
      
      const ocupacaoDiaPorcentagem = totalQuartos > 0 ? Math.round((ocupacaoNoDia / totalQuartos) * 100) : 0;
      dadosGrafico.push(ocupacaoDiaPorcentagem);
    }

    return {
      stats: {
        entradas: entradasHoje,
        saidas: saidasHoje,
        ocupacao: `${taxaOcupacao}%`,
        pendencias,
        livres,
        limpeza: emLimpeza
      },
      movimentacoes: this.mapReservationsToFrontend(rawMovimentacoes),
      grafico: {
        labels: labelsGrafico,
        dados: dadosGrafico
      }
    };
  }

  async searchGuests(query: string) {
    const rawMovimentacoes = await this.prisma.reserva.findMany({
      where: {
        hospedes: {
          some: {
            hospede: { nome: { contains: query, mode: 'insensitive' } }
          }
        }
      },
      take: 5,
      orderBy: { atualizadoEm: 'desc' },
      include: {
        quarto: true,
        hospedes: { include: { hospede: true }, take: 1 }
      }
    });

    return { movimentacoes: this.mapReservationsToFrontend(rawMovimentacoes) };
  }

  private mapReservationsToFrontend(reservas: any[]) {
    return reservas.map(r => ({
      reserva: r.numeroReserva || r.id.toString(), 
      status: r.situacao,
      nome: r.hospedes[0]?.hospede?.nome || 'Não identificado',
      quarto: r.quarto?.numero || 'N/A',
      saida: dayjs.utc(r.dataSaida).format('DD/MM/YYYY')
    }));
  }
}