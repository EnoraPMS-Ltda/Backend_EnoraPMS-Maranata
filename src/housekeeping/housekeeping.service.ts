import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHousekeepingTaskDto, UpdateHousekeepingTaskDto } from './housekeeping.dto';
import { StatusGovernanca, PrioridadeManutencao } from '@prisma/client';

@Injectable()
export class HousekeepingService {
  constructor(private prisma: PrismaService) {}

  // Obter tarefas do dia atual
  async getTodayTasks() {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);

    return this.prisma.governanca.findMany({
      where: {
        dataPrevista: {
          gte: startOfDay,
          lt: endOfDay,
        },
      },
      include: {
        quarto: true, // Traz os dados do quarto junto com a tarefa
      },
      orderBy: { criadoEm: 'desc' },
    });
  }

  // Criar nova tarefa
  async createTask(data: CreateHousekeepingTaskDto) {
    return this.prisma.governanca.create({
      data: {
        quartoId: Number(data.quartoId),
        tipo: data.tipo || 'Check-out',
        descricao: data.descricao || '',
        status: data.status || StatusGovernanca.PENDENTE,
        prioridade: data.prioridade || PrioridadeManutencao.MEDIA,
        dataPrevista: data.dataPrevista ? new Date(data.dataPrevista) : new Date(),
      },
      include: {
        quarto: true,
      }
    });
  }

  // Obter tarefa por ID
  async getTaskById(id: number) {
    return this.prisma.governanca.findUnique({
      where: { id },
      include: { quarto: true },
    });
  }

  // Atualizar tarefa
  async updateTask(id: number, data: UpdateHousekeepingTaskDto) {
    const updateData: any = { ...data };
    
    // Converte o ID do quarto para número se for enviado
    if (data.quartoId) updateData.quartoId = Number(data.quartoId);
    // Converte a data se for enviada
    if (data.dataPrevista) updateData.dataPrevista = new Date(data.dataPrevista);

    return this.prisma.governanca.update({
      where: { id },
      data: updateData,
      include: { quarto: true },
    });
  }

  // Deletar tarefa
  async deleteTask(id: number) {
    return this.prisma.governanca.delete({
      where: { id },
    });
  }

  // Obter todas as tarefas (para histórico/relatórios)
  async getAllTasks() {
    return this.prisma.governanca.findMany({
      include: { quarto: true },
      orderBy: { dataPrevista: 'desc' },
    });
  }

  // Obter estatísticas do dia adaptadas aos Enums do Prisma
  async getTodayStats() {
    const tasks = await this.getTodayTasks();
    
    return {
      total: tasks.length,
      pendente: tasks.filter(t => t.status === StatusGovernanca.PENDENTE).length,
      em_limpeza: tasks.filter(t => t.status === StatusGovernanca.EM_ANDAMENTO).length,
      pronto: tasks.filter(t => t.status === StatusGovernanca.CONCLUIDA).length,
    };
  }
}