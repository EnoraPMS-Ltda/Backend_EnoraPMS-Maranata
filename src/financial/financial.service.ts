import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
<<<<<<< HEAD
import { CreateTransactionDto, CreateTurnReminderDto } from './financial.dto';
=======
import { CreateTransactionDto } from './financial.dto';
import { HotelStatusResponseDto } from './financial.dto';
import { StatusReserva } from '@prisma/client';
>>>>>>> 3b34730 (Adiciona rota para obter status do hotel e implementa lógica de contagem de check-ins e check-outs)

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

<<<<<<< HEAD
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
=======
 async getRealTimeHotelStatus(): Promise<HotelStatusResponseDto> {
    try {
      const hoje = new Date();
      
      // Criando os ranges de data truncados para o dia atual no Postgres
      const inicioHoje = new Date(hoje.setHours(0, 0, 0, 0));
      const fimHoje = new Date(hoje.setHours(23, 59, 59, 999));

      // 1. Check-ins previstos para hoje (Reservas criadas com entrada hoje)
      const checkInsHoje = await this.prisma.reserva.count({
        where: {
          dataEntrada: {
            gte: inicioHoje,
            lte: fimHoje,
          },
          situacao: StatusReserva.CRIADA,
        },
      });

      // 2. Check-outs esperados para hoje (Reservas em andamento com saída hoje)
      const checkOutsHoje = await this.prisma.reserva.count({
        where: {
          dataSaida: {
            gte: inicioHoje,
            lte: fimHoje,
          },
          situacao: StatusReserva.EM_ANDAMENTO,
        },
      });

      // 3. Taxa de Ocupação Real do Hotel
      const totalQuartos = await this.prisma.quarto.count();
      
      const quartosOcupados = await this.prisma.reserva.count({
        where: {
          situacao: StatusReserva.EM_ANDAMENTO,
        },
      });

      const taxaOcupacao = totalQuartos > 0 
        ? Math.round((quartosOcupados / totalQuartos) * 100) 
        : 0;

      return {
        checkIns: checkInsHoje,
        checkOuts: checkOutsHoje,
        ocupacao: taxaOcupacao,
      };

    } catch (error) {
      console.error('Erro ao processar dados reais de ocupação:', error);
      throw new InternalServerErrorException('Erro interno ao carregar o status operacional.');
    }
>>>>>>> 3b34730 (Adiciona rota para obter status do hotel e implementa lógica de contagem de check-ins e check-outs)
  }
}