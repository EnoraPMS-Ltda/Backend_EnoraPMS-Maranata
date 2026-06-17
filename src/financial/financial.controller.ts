import { Body, Controller, Get, Post, HttpCode, HttpStatus } from '@nestjs/common';
import { FinancialService } from './financial.service';
<<<<<<< HEAD
import { CreateTransactionDto, CreateTurnReminderDto } from './financial.dto'; // 1. Corrigido o nome da importação
=======
import { CreateTransactionDto } from './financial.dto'; // 1. Corrigido o nome da importação
import { HotelStatusResponseDto } from './financial.dto';
>>>>>>> 3b34730 (Adiciona rota para obter status do hotel e implementa lógica de contagem de check-ins e check-outs)

@Controller('financial')
export class FinancialController {
  constructor(private readonly financialService: FinancialService) {}

  @Get('today')
  async getToday() {
    const result = await this.financialService.getTodayTransactions();
    const items = result.items.map((item) => ({
      id: item.id,
      descricao: item.descricao,
      valor: Number(item.valor),
      metodo: item.metodo,
      tipo: item.tipo,
      time: item.criadoEm ? item.criadoEm.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : null,
    }));

    return { items, total: result.total };
  }

  @Post()
  async createTransaction(@Body() payload: CreateTransactionDto) { // 2. Corrigido o tipo aqui
    // 3. O objeto deve respeitar exatamente os nomes do DTO (descricao, valor, metodo, tipo)
    const data = {
      descricao: payload.descricao,
      valor: Number(payload.valor),
      metodo: payload.metodo,
      tipo: payload.tipo,
    };
    return this.financialService.createTransaction(data);
  }

  @Get('turn-reminders')
  async getTurnReminders() {
    const reminders = await this.financialService.getTurnReminders();
    return reminders.map((item) => ({
      id: item.id,
      titulo: item.titulo,
      descricao: item.descricao,
      criadoEm: item.criadoEm,
      atualizadoEm: item.atualizadoEm,
    }));
  }

  @Post('turn-reminders')
  async createTurnReminder(@Body() payload: CreateTurnReminderDto) {
    return this.financialService.createTurnReminder(payload);
  }

  @Get()
  async getAll() {
    return this.financialService.getAllTransactions();
  }

  @Get('hotel-status')
  @HttpCode(HttpStatus.OK)
  async getHotelStatus(): Promise<HotelStatusResponseDto> {
    return await this.financialService.getRealTimeHotelStatus();
  }
}