import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  Headers,
  BadRequestException,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { randomUUID } from 'crypto';
import {
  BuscarHospedeDto,
  CriarReservaDto,
  AtualizarReservaDto,
  VincularHospedeDto,
  AtualizarStatusHospedeDto,
} from './reservation.security.dto';

// Classes utilitárias no topo para evitar o erro de inicialização em tempo de execução (TDZ)
class PatchedUpdateReservaDto extends AtualizarReservaDto {}
class StarsStatusHospedeDto extends AtualizarStatusHospedeDto {}

// ---------- Mapeador Bidirecional Sênior (Mantém o Contrato do Frontend) ----------
const snakeReservation = (r: any) => ({
  reserva_id: r.id,
  numero_reserva: r.numeroReserva,
  numero_reserva_ota: r.numeroReservaOta,
  data_entrada: r.dataEntrada.toISOString().split('T')[0],
  data_saida: r.dataSaida.toISOString().split('T')[0],
  origem_reserva_id: r.origemReservaId,
  origem_reserva_label: 'Meio de Hospedagem',
  situacao_reserva_id: r.situacao,
  situacao_reserva_label: situacaoLabel(r.situacao),
  link_precheckin: r.linkPreCheckin,
  quarto: r.quarto,
  hospede_responsavel: r.hospedeResponsavel?.nome,
  hospede_responsavel_id: r.hospedeResponsavelId,
  valor_total: r.valorTotal,
  forma_pagamento: r.formaPagamento,
  status_pagamento: r.statusPagamento,
  pago_em: r.pagoEm ? r.pagoEm.toISOString().slice(0, 10) : null,
  meio_transporte: r.meioTransporte,
  motivo_viagem: r.motivoViagem,
  // Campos de Auditoria de Usuário entregues ao Frontend
  criado_por: r.criadoPor || 'Usuario Desconhecido',
  atualizado_por: r.atualizadoPor || null,
  createdAt: r.criadoEm,
  updatedAt: r.atualizadoEm,
  canceledAt: r.canceladoEm,
  hospedes: r.hospedes ? r.hospedes.map((h: any) => ({
      hospede: {
        hospede_id: h.id, 
        responsavel_quarto: h.responsavel,
        situacao_hospede_id: h.situacao,
        situacao_hospede: situacaoHospedeLabel(h.situacao) 
      },
      pessoa: {
        id: h.hospede?.id,
        nome: h.hospede?.nome,
        tipo_documento_id: h.hospede?.tipoDocumento,
        numero: h.hospede?.numeroDocumento
      }
    })) : [],
});

const snakeHospede = (g: any) => ({
  id: g.id,
  nome: g.nome,
  tipo_documento: g.tipoDocumento,
  numero_documento: g.numeroDocumento,
  email: g.email,
  telefone: g.telefone,
});

const situacaoLabel = (s: string) =>
  ({
    CRIADA: 'Criada',
    EM_ANDAMENTO: 'Em Andamento',
    CONCLUIDA: 'Concluída',
    CANCELADA: 'Cancelada',
    NOSHOW: 'No-Show',
  })[s] ?? s;

const situacaoHospedeLabel = (s: string) =>
  ({
    AGUARDANDO_CHECKIN: 'Aguardando Check-in',
    PRECHECKIN_PENDENTE: 'Pré-check-in Pendente',
    PRECHECKIN_REALIZADO: 'Pré-check-in realizado',
    CHECKIN_REALIZADO: 'Check-in realizado',
    CHECKOUT_REALIZADO: 'Check-out realizado',
    NOSHOW: 'No-show',
  })[s] ?? s;

const STATUS_VALIDOS_GUEST = [
  'PRECHECKIN_REALIZADO',
  'CHECKIN_REALIZADO',
  'CHECKOUT_REALIZADO',
  'NOSHOW',
];

// ---------- Controller ----------
@Controller('reservations')
export class ReservationsController {
  private readonly logger = new Logger(ReservationsController.name);

  constructor(private readonly prisma: PrismaService) {}

  private parseDateUtc(dateStr: string): Date {
    return new Date(`${dateStr.split('T')[0]}T00:00:00.000Z`);
  }

  // =================== HÓSPEDE ===================   
  @Post('buscar-hospede')
  async buscarHospede(@Body() dto: BuscarHospedeDto) {
    const docLimpo = dto.numero_documento.replace(/\D/g, '');

    const guest = await this.prisma.hospede.findUnique({
      where: { numeroDocumento: docLimpo },
    });

    if (!guest) {
      throw new NotFoundException('Nenhum hóspede localizado com o documento informado.');
    }

    return snakeHospede(guest);
  }

  // =================== QUARTOS DISPONÍVEIS ===================
  @Get('available-rooms')
  async availableRooms(
    @Query('data_entrada') dataEntrada: string,
    @Query('data_saida') dataSaida: string,
    @Query('exclude_reserva_id') excludeId?: string,
  ) {
    if (!dataEntrada || !dataSaida) {
      throw new BadRequestException('As datas de entrada e saída são obrigatórias.');
    }
    const entrada = this.parseDateUtc(dataEntrada);
    const saida = this.parseDateUtc(dataSaida);

    if (saida <= entrada) throw new BadRequestException('A data de saída deve ser posterior à entrada.');

    const todosQuartos = await this.prisma.quarto.findMany({
      select: { numero: true },
      orderBy: { numero: 'asc' },
    });

    const ocupados = await this.prisma.reserva.findMany({
      where: {
        situacao: { in: ['CRIADA', 'EM_ANDAMENTO'] },
        dataEntrada: { lt: saida },
        dataSaida: { gt: entrada },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { quarto: true },
    });
    
    const quartosOcupados = new Set(ocupados.map(o => o.quarto));

    return todosQuartos
      .filter(q => !quartosOcupados.has(q.numero))
      .map(q => ({ numero: q.numero }));
  }

  // =================== RESERVAS ===================
  @Get()
  async findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('situacao') situacao?: string,
    @Query('dataEntrada') dataEntrada?: string,
    @Query('dataSaida') dataSaida?: string,
    @Query('search') search?: string,
  ) {
    const take = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const skip = (Math.max(Number(page), 1) - 1) * take;

    const where: any = {};
    if (situacao) where.situacao = situacao;
    if (dataEntrada) where.dataEntrada = { gte: this.parseDateUtc(dataEntrada) };
    if (dataSaida) where.dataSaida = { lte: this.parseDateUtc(dataSaida) };
    
    if (search) {
      where.OR = [
        { numeroReserva: { contains: search, mode: 'insensitive' } },
        { quarto: { contains: search, mode: 'insensitive' } },
        { hospedeResponsavel: { nome: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [reservations, total] = await Promise.all([
      this.prisma.reserva.findMany({
        where,
        include: { hospedeResponsavel: true, hospedes: { include: { hospede: true } } },
        orderBy: { criadoEm: 'desc' },
        skip,
        take,
      }),
      this.prisma.reserva.count({ where }),
    ]);

    return {
      data: reservations.map(snakeReservation),
      meta: {
        total,
        page: Number(page),
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const res = await this.prisma.reserva.findUnique({
      where: { id },
      include: {
        hospedeResponsavel: true,
        hospedes: { include: { hospede: true } },
      },
    });
    if (!res) throw new NotFoundException('Reserva não encontrada.');
    return snakeReservation(res);
  }

@Post()
  async create(
    @Headers('nome_operador') nomeOperador = 'Sistema', // Captura o nome de quem está logado
    @Body() dto: CriarReservaDto,
  ) {
    const entrada = this.parseDateUtc(dto.data_entrada);
    const saida = this.parseDateUtc(dto.data_saida);

    if (saida <= entrada) throw new BadRequestException('A data de saída deve ser posterior à entrada.');

    const conflito = await this.prisma.reserva.findFirst({
      where: {
        quarto: dto.quarto,
        situacao: { in: ['CRIADA', 'EM_ANDAMENTO'] },
        dataEntrada: { lt: saida },
        dataSaida: { gt: entrada },
      },
    });
    if (conflito) {
      throw new ConflictException(
        `O quarto ${dto.quarto} já possui reserva ativa no período de ${conflito.dataEntrada.toISOString().slice(0, 10)} a ${conflito.dataSaida.toISOString().slice(0, 10)}`,
      );
    }

    let targetGuestId = dto.hospede_id;

    if (!targetGuestId && dto.numero_documento) {
      const docLimpo = dto.numero_documento.replace(/\D/g, '');
      let guest = await this.prisma.hospede.findUnique({ where: { numeroDocumento: docLimpo } });
      
      if (!guest) {
        if (!dto.hospede_nome) throw new BadRequestException('Nome do hóspede é obrigatório para novo cadastro.');
        
        guest = await this.prisma.hospede.create({
          data: {
            nome: dto.hospede_nome,
            tipoDocumento: dto.tipo_documento || 'CPF',
            numeroDocumento: docLimpo,
            genero: 'NAOINFORMADO', 
            dataNascimento: new Date('1900-01-01T00:00:00.000Z'), 
            criadoPor: nomeOperador, // Grava o nome do usuário logado no hóspede se for cadastro novo
          },
        });
      }
      targetGuestId = guest.id;
    }

    if (!targetGuestId) throw new BadRequestException('Forneça o ID ou o número de documento do hóspede.');

    const year = new Date().getFullYear();
    const ultimaReserva = await this.prisma.reserva.findFirst({
      where: { numeroReserva: { startsWith: `RES-${year}-` } },
      orderBy: { numeroReserva: 'desc' },
    });
    
    let seq = 1;
    if (ultimaReserva) {
      const match = ultimaReserva.numeroReserva.match(/RES-\d{4}-(\d{4})/);
      if (match) seq = parseInt(match[1], 10) + 1;
    }
    const numeroReserva = `RES-${year}-${String(seq).padStart(4, '0')}`;

    const reservation = await this.prisma.$transaction(async (tx) => {
      const reserva = await tx.reserva.create({
        data: {
          numeroReserva,
          dataEntrada: entrada,
          dataSaida: saida,
          origemReservaId: dto.origem_reserva_id || 'MEIOHOSPEDAGEM',
          quarto: dto.quarto,
          valorTotal: dto.valor_total ?? null,
          formaPagamento: dto.forma_pagamento,
          statusPagamento: dto.status_pagamento || 'pendente',
          pagoEm: dto.status_pagamento === 'pago' && dto.pago_em ? new Date(dto.pago_em) : null,
          meioTransporte: dto.meio_transporte,
          motivoViagem: dto.motivo_viagem,
          hospedeResponsavelId: targetGuestId!,
          linkPreCheckin: randomUUID(),
          criadoPor: nomeOperador, // Persiste o nome de quem fez no banco de dados
        },
        include: { hospedeResponsavel: true },
      });

      await tx.reservaHospede.create({
        data: {
          reservaId: reserva.id,
          hospedeId: targetGuestId!,
          situacao: 'AGUARDANDO_CHECKIN',
          responsavel: true,
        },
      });

      return reserva;
    });

    this.logger.log(
      `[AUDITORIA] Ação: CRIAÇÃO_RESERVA | Operador: [${nomeOperador}] | Código: [${reservation.numeroReserva}] | Quarto: [${reservation.quarto}]`
    );

    return snakeReservation(reservation);
  }

@Put(':id')
  async update(
    @Param('id') id: string, 
    @Headers('nome_operador') nomeOperador = 'Sistema', // Captura o nome de quem está logado
    @Body() dto: PatchedUpdateReservaDto
  ) {
    const reserva = await this.prisma.reserva.findUnique({ where: { id } });
    if (!reserva) throw new NotFoundException('Reserva não encontrada.');
    if (reserva.situacao !== 'CRIADA') {
      throw new BadRequestException('Apenas reservas com status CRIADA podem ser editadas.');
    }

    const dados: any = {};
    if (dto.hospede_id) dados.hospedeResponsavelId = dto.hospede_id;
    if (dto.data_entrada) dados.dataEntrada = this.parseDateUtc(dto.data_entrada);
    if (dto.data_saida) dados.dataSaida = this.parseDateUtc(dto.data_saida);
    if (dto.quarto) dados.quarto = dto.quarto;
    if (dto.meio_transporte) dados.meioTransporte = dto.meio_transporte;
    if (dto.motivo_viagem) dados.motivoViagem = dto.motivo_viagem;
    if (dto.origem_reserva_id) dados.origemReservaId = dto.origem_reserva_id;
    if (dto.valor_total !== undefined) dados.valorTotal = dto.valor_total;
    if (dto.forma_pagamento) dados.formaPagamento = dto.forma_pagamento;
    if (dto.status_pagamento) {
      dados.statusPagamento = dto.status_pagamento;
      if (dto.status_pagamento === 'pago' && dto.pago_em) {
        dados.pagoEm = new Date(dto.pago_em);
      }
    }

    // Vincula o nome de quem editou no campo de atualização
    dados.atualizadoPor = nomeOperador;

    const entrada = dados.dataEntrada || reserva.dataEntrada;
    const saida = dados.dataSaida || reserva.dataSaida;
    const quarto = dados.quarto || reserva.quarto;

    if (dados.dataEntrada || dados.dataSaida || dados.quarto) {
      const conflito = await this.prisma.reserva.findFirst({
        where: {
          id: { not: id },
          quarto,
          situacao: { in: ['CRIADA', 'EM_ANDAMENTO'] },
          dataEntrada: { lt: saida },
          dataSaida: { gt: entrada },
        },
      });
      if (conflito) {
        throw new ConflictException(
          `O quarto ${quarto} já está reservado de ${conflito.dataEntrada.toISOString().slice(0, 10)} a ${conflito.dataSaida.toISOString().slice(0, 10)}`,
        );
      }
    }

    const updated = await this.prisma.reserva.update({
      where: { id },
      data: dados,
      include: { hospedeResponsavel: true },
    });

    this.logger.log(
      `[AUDITORIA] Ação: ATUALIZAÇÃO_RESERVA | Operador: [${nomeOperador}] | Código: [${updated.numeroReserva}]`
    );

    return snakeReservation(updated);
  }

@Patch(':id/cancel')
  async cancel(@Param('id') id: string, @Headers('nome_operador') nomeOperador = 'Sistema') {
    const reserva = await this.prisma.reserva.findUnique({ where: { id } });
    if (!reserva) throw new NotFoundException('Reserva não encontrada.');
    if (!['CRIADA', 'EM_ANDAMENTO'].includes(reserva.situacao)) {
      throw new BadRequestException('Reserva não pode ser cancelada no status operacional atual.');
    }

    const updated = await this.prisma.reserva.update({
      where: { id },
      data: { situacao: 'CANCELADA', canceladoEm: new Date(), atualizadoPor: nomeOperador },
      include: { hospedeResponsavel: true },
    });

    this.logger.warn(
      `[AUDITORIA] Ação: CANCELAMENTO_RESERVA | Operador: [${nomeOperador}] | Código Reserva: [${reserva.numeroReserva}]`
    );

    return snakeReservation(updated);
  }

  @Post(':id/pre-checkin') // Gerar ou atualizar link de pré-check-in
  async preCheckin(@Param('id') id: string) {
    const reserva = await this.prisma.reserva.findUnique({ where: { id } });
    if (!reserva) throw new NotFoundException('Reserva não encontrada.');

    let link = reserva.linkPreCheckin;
    if (!link) {
      link = randomUUID();
      await this.prisma.reserva.update({
        where: { id },
        data: { linkPreCheckin: link },
      });
    }

    await this.prisma.reservaHospede.updateMany({
      where: { reservaId: id, responsavel: true },
      data: { situacao: 'PRECHECKIN_REALIZADO', preCheckinEm: new Date() },
    });

    return { link_precheckin: link, mensagem: 'Link de pré-check-in gerado/atualizado com sucesso.' };
  }

  // =================== GERENCIAR COMPANHEIROS DE QUARTO ===================

  @Post(':id/guests')
  async addGuest(@Param('id') id: string, @Body() dto: VincularHospedeDto) {
    const reserva = await this.prisma.reserva.findUnique({ where: { id } });
    if (!reserva) throw new NotFoundException('Reserva não encontrada.');

    const guest = await this.prisma.hospede.findUnique({ where: { id: dto.hote_guest_id } });
    if (!guest) throw new NotFoundException('Hóspede não encontrado.');

    const existente = await this.prisma.reservaHospede.findFirst({
      where: { reservaId: id, hospedeId: dto.hote_guest_id },
    });
    if (existente) throw new ConflictException('Hóspede já está vinculado a esta reserva.');

    await this.prisma.reservaHospede.create({
      data: {
        reservaId: id,
        hospedeId: dto.hote_guest_id,
        situacao: 'AGUARDANDO_CHECKIN',
        responsavel: false,
      },
    });

    return { message: 'Acompanhante adicionado com sucesso.' };
  }

  @Delete(':id/guests/:guestId')
  async removeGuest(@Param('id') id: string, @Param('guestId') guestId: string) {
    const vinculo = await this.prisma.reservaHospede.findFirst({
      where: { reservaId: id, hospedeId: guestId },
    });
    if (!vinculo) throw new NotFoundException('Hóspede não está vinculado a esta reserva.');
    if (vinculo.responsavel) throw new BadRequestException('Não é possível remover o hóspede responsável.');

    await this.prisma.reservaHospede.delete({
      where: { id: vinculo.id },
    });
    return { message: 'Acompanhante removido com sucesso.' };
  }

  @Patch(':id/guests/:guestId/status')
  async updateGuestStatus(
    @Param('id') id: string,
    @Param('guestId') guestId: string,
    @Body() dto: StarsStatusHospedeDto,
  ) {
    if (!STATUS_VALIDOS_GUEST.includes(dto.status)) {
      throw new BadRequestException('Status inválido. Permitidos: ' + STATUS_VALIDOS_GUEST.join(', '));
    }

    const vinculo = await this.prisma.reservaHospede.findFirst({
      where: { reservaId: id, hospedeId: guestId },
    });
    if (!vinculo) throw new NotFoundException('Hóspede não está vinculado a esta acomodação.');

    const dataByStatus: any = { situacao: dto.status };
    const timestamp = dto.data_hora ? new Date(dto.data_hora) : new Date();

    if (dto.status === 'CHECKIN_REALIZADO') dataByStatus.checkinEm = timestamp;
    else if (dto.status === 'CHECKOUT_REALIZADO') dataByStatus.checkoutEm = timestamp;
    else if (dto.status === 'NOSHOW') dataByStatus.noShowEm = timestamp;

    await this.prisma.reservaHospede.update({
      where: { id: vinculo.id },
      data: dataByStatus,
    });

    return { message: `Status operacional do hóspede atualizado para ${dto.status}` };
  }
}