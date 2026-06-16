import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTransactionDto, CreateTurnReminderDto } from './financial.dto';

@Injectable()
export class FinancialService {
  constructor(private prisma: PrismaService) {}

  async getTodayTransactions() {
    const now = new Date();
    // Horário de início e fim do dia atual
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

    // O Prisma devolve o 'valor' como tipo Decimal. Precisamos converter para Number para somar.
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
        reservaId: data.reservaId // Opcional, caso a transação venha amarrada a uma reserva
      }
    });
  }

  async getAllTransactions() {
    return this.prisma.financeiro.findMany({
      orderBy: { criadoEm: 'desc' },
    });
  }

  async getTurnReminders() {
    return this.prisma.lembreteTurno.findMany({
      orderBy: { criadoEm: 'desc' },
    });
  }

  async createTurnReminder(data: CreateTurnReminderDto) {
    return this.prisma.lembreteTurno.create({
      data: {
        titulo: data.titulo,
        descricao: data.descricao,
      },
    });
  }
}