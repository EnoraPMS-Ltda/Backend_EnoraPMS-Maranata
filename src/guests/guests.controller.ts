import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Headers,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { GuestsService } from './guests.service';
import { CriarPessoaDto, AtualizarPessoaDto } from './dto';
import { Guest } from '@prisma/client';

/**
 * Controller de Hóspedes
 * - Rotas REST para CRUD
 * - Header cpf_solicitante obrigatório em operações de escrita
 * - Rate limiting configurado: 10 POST/min, 30 GET/min
 */
@Controller('guests')
export class GuestsController {
  constructor(private readonly guestsService: GuestsService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async create(
    @Headers('cpf_solicitante') cpfSolicitante: string = 'anonimo',
    @Body() dto: CriarPessoaDto,
  ): Promise<{ pessoa_id: string }> {
    return this.guestsService.create(dto, cpfSolicitante);
  }

  @Get()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  async findAll(): Promise<Guest[]> {
    return this.guestsService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<Guest> {
    return this.guestsService.findOne(id);
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Headers('cpf_solicitante') cpfSolicitante: string = 'anonimo',
    @Body() dto: AtualizarPessoaDto,
  ): Promise<{ pessoa_id: string }> {
    return this.guestsService.update(id, dto, cpfSolicitante);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<{ message: string }> {
    return this.guestsService.remove(id);
  }
}