import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTransactionDto } from './financial.dto';

@Injectable()
export class FinancialService {
  constructor(private prisma: PrismaService) {}

  async getTodayTransactions() {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);

    const items = await this.prisma.financeiro.findMany({
      where: {
        criadoEm: {
          gte: startOfDay,
          lt: endOfDay,
        },
      },
      orderBy: { criadoEm: 'desc' },
    });

    const total = items.reduce((sum, item) => sum + Number(item.valor), 0);
    return { items, total };
  }

  async createTransaction(data: CreateTransactionDto) {
    return this.prisma.financeiro.create({ 
      data: {
        descricao: data.descricao,
        valor: data.valor,
        metodo: data.metodo,
        tipo: data.tipo,
        reservaId: data.reservaId
      }
    });
  }

  async updateTransaction(id: number, data: CreateTransactionDto) {
    const transacao = await this.prisma.financeiro.findUnique({ where: { id } });
    if (!transacao) throw new NotFoundException('Lançamento não encontrado no banco.');

    return this.prisma.financeiro.update({
      where: { id },
      data: {
        descricao: data.descricao,
        valor: data.valor,
        metodo: data.metodo,
        tipo: data.tipo,
        reservaId: data.reservaId
      }
    });
  }

  async getAllTransactions() {
    return this.prisma.financeiro.findMany({
      orderBy: { criadoEm: 'desc' },
    });
  }

  // =========================================================================
  // COCKPIT OPERACIONAL: CALCULADO EXATAMENTE PELOS ENUMS DO SEU SCHEMA
  // =========================================================================
  async getHotelOperationalStatus() {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);

    // 1. Check-ins do dia baseados na tabela ReservaHospede e no Enum StatusHospede
    const checkInsCount = await this.prisma.reservaHospede.count({
      where: {
        situacao: 'AGUARDANDO_CHECKIN',
        criadoEm: { gte: startOfDay, lt: endOfDay }
      }
    });

    // 2. Check-outs baseados no vencimento da Reserva (dataSaida) que estão EM_ANDAMENTO hoje
    const checkOutsCount = await this.prisma.reserva.count({
      where: {
        situacao: 'EM_ANDAMENTO',
        dataSaida: { gte: startOfDay, lt: endOfDay }
      }
    });

    // 3. Cálculo Real da Taxa de Ocupação baseada no histórico de StatusQuarto
    const totalQuartos = await this.prisma.quarto.count();
    const quartosOcupados = await this.prisma.statusQuarto.count({
      where: {
        situacao: 'OCUPADO',
        criadoEm: { gte: startOfDay, lt: endOfDay }
      }
    });

    const ocupacaoPercent = totalQuartos > 0 ? Math.round((quartosOcupados / totalQuartos) * 100) : 0;

    return {
      checkIns: checkInsCount,
      checkOuts: checkOutsCount,
      ocupacao: ocupacaoPercent
    };
  }

  // =========================================================================
  // LEMBRETES SALVOS DIRETAMENTE NO BANCO DE DADOS POSTGRESQL
  // =========================================================================
  async getRecentReminders() {
    return (this.prisma)['lembreteTurno'].findMany({
      take: 10,
      orderBy: { criadoEm: 'desc' },
    });
  }

  async createReminder(data: { titulo?: string; descricao: string }) {
    return (this.prisma)['lembreteTurno'].create({
      data: {
        titulo: data.titulo || 'Sem título',
        descricao: data.descricao,
      },
    });
  }
}