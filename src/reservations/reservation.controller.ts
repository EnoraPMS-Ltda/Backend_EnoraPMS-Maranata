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
  HttpCode,
  HttpStatus,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { randomUUID } from 'crypto';

// ---------- Helpers de mapeamento ----------
const snakeReservation = (r: any) => ({
  reserva_id: r.id,
  numero_reserva: r.numeroReserva,
  numero_reserva_ota: r.numeroReservaOta,
  data_entrada: r.dataEntrada,
  data_saida: r.dataSaida,
  origem_reserva_id: r.origemReservaId,
  origem_reserva_label: 'Meio de Hospedagem', // sempre fixo conforme frontend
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
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
  canceledAt: r.canceledAt,
  // Converte a lista de hóspedes vinculados
  hospedes: r.hospedes?.map((h: any) => ({
    hospede: {
      hospede_id: h.hoteGuestId,
      situacao_hospede_id: h.situacao,
      situacao_hospede: situacaoHospedeLabel(h.situacao),
      responsavel_quarto: h.responsavel,
      preCheckinEm: h.preCheckinEm,
      checkinEm: h.checkinEm,
      checkoutEm: h.checkoutEm,
    },
    pessoa: {
      nome: h.hoteGuest?.nome,
      tipo_documento_id: h.hoteGuest?.tipoDocumento ?? 'CPF',
      numero: h.hoteGuest?.numeroDocumento,
    },
  })),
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
    PRECHECKIN_REALIZADO: 'Pré-check-in',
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
  constructor(private readonly prisma: PrismaService) {}

  // =================== HÓSPEDE ===================   

@Post('buscar-hospede')
async buscarHospede(
  @Body() body: { tipo_documento: string; numero_documento: string },
) {
  const { tipo_documento, numero_documento } = body;
  if (!tipo_documento || !numero_documento) {
    throw new BadRequestException('tipo_documento e numero_documento são obrigatórios');
  }

  const docLimpo = numero_documento.replace(/\D/g, '');

  // 1. Buscar primeiro na tabela HoteGuest (específica para reservas)
  let guest = await this.prisma.hoteGuest.findUnique({
    where: { numeroDocumento: docLimpo },
  });

  // 2. Se não encontrou, buscar na tabela Guest (módulo de hóspedes)
  if (!guest) {
    const legacyGuest = await this.prisma.guest.findUnique({
      where: { doc_number: docLimpo },
    });
    if (legacyGuest) {
      // Mapear para o formato esperado pelo frontend
      return {
        id: legacyGuest.id,                // ID do Guest original
        nome: legacyGuest.name,
        tipo_documento: legacyGuest.doc_type,
        numero_documento: legacyGuest.doc_number,
        email: legacyGuest.email,
        telefone: legacyGuest.phone,
      };
    }
  }

  if (!guest) {
    throw new NotFoundException('Hóspede não encontrado');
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
      throw new BadRequestException('data_entrada e data_saida são obrigatórios');
    }
    const entrada = new Date(dataEntrada);
    const saida = new Date(dataSaida);
    if (saida <= entrada) throw new BadRequestException('Período inválido');

    // Busca todos os quartos cadastrados na tabela Room
    const todosQuartos = await this.prisma.room.findMany({
      select: { number: true },
      orderBy: { number: 'asc' },
    });

    // Quartos ocupados no período
    const ocupados = await this.prisma.reservation.findMany({
      where: {
        situacao: { in: ['CRIADA', 'EM_ANDAMENTO'] },
        dataEntrada: { lt: saida },
        dataSaida: { gt: entrada },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { quarto: true },
    });
    const quartosOcupados = new Set(ocupados.map(o => o.quarto));

    const disponiveis = todosQuartos
      .filter(q => !quartosOcupados.has(q.number))
      .map(q => ({ numero: q.number }));

    return disponiveis;
  }

  // =================== RESERVAS ===================
  // 2. Listar reservas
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
    if (dataEntrada) where.dataEntrada = { gte: new Date(dataEntrada) };
    if (dataSaida) where.dataSaida = { lte: new Date(dataSaida) };
    if (search) {
      where.OR = [
        { numeroReserva: { contains: search, mode: 'insensitive' } },
        { quarto: { contains: search, mode: 'insensitive' } },
        { hospedeResponsavel: { nome: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [reservations, total] = await Promise.all([
      this.prisma.reservation.findMany({
        where,
        include: { hospedeResponsavel: true, hospedes: { include: { hoteGuest: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      this.prisma.reservation.count({ where }),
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

  // 3. Detalhar reserva
  @Get(':id')
  async findOne(@Param('id') id: string) {
    const res = await this.prisma.reservation.findUnique({
      where: { id },
      include: {
        hospedeResponsavel: true,
        hospedes: { include: { hoteGuest: true } },
      },
    });
    if (!res) throw new NotFoundException('Reserva não encontrada');
    return snakeReservation(res);
  }

  // 1. Criar reserva
  @Post()
  async create(
    @Body()
    body: {
      hospede_id?: string;
      hospede_nome?: string;
      tipo_documento?: string;
      numero_documento?: string;
      data_entrada: string;
      data_saida: string;
      quarto: string;
      meio_transporte: string;
      motivo_viagem: string;
      origem_reserva_id?: string;
      valor_total?: number;
      forma_pagamento?: string;
      status_pagamento?: string;
      pago_em?: string;
    },
  ) {
    const {
      hospede_id,
      hospede_nome,
      tipo_documento = 'CPF',
      numero_documento,
      data_entrada,
      data_saida,
      quarto,
      meio_transporte,
      motivo_viagem,
      origem_reserva_id = 'MEIOHOSPEDAGEM',
      valor_total,
      forma_pagamento,
      status_pagamento = 'pendente',
      pago_em,
    } = body;

    // Validações básicas
    if (!data_entrada || !data_saida || !quarto || !meio_transporte || !motivo_viagem) {
      throw new BadRequestException('Campos obrigatórios faltando');
    }

    const entrada = new Date(data_entrada);
    const saida = new Date(data_saida);
    if (saida <= entrada) throw new BadRequestException('Data de saída deve ser posterior à entrada');

    // Disponibilidade do quarto
    const conflito = await this.prisma.reservation.findFirst({
      where: {
        quarto,
        situacao: { in: ['CRIADA', 'EM_ANDAMENTO'] },
        dataEntrada: { lt: saida },
        dataSaida: { gt: entrada },
      },
    });
    if (conflito) {
      throw new ConflictException(
        `Quarto ${quarto} já possui reserva no período ${conflito.dataEntrada.toISOString().slice(0,10)} a ${conflito.dataSaida.toISOString().slice(0,10)}`,
      );
    }

    // Resolver hóspede
 let guestId: string;
if (hospede_id) {
  // 1. Tenta em HoteGuest
  let guest = await this.prisma.hoteGuest.findUnique({ where: { id: hospede_id } });
  
  // 2. Se não achou, procura na tabela Guest (legada) e cria HoteGuest correspondente
  if (!guest) {
    const legacyGuest = await this.prisma.guest.findUnique({ where: { id: hospede_id } });
    if (legacyGuest) {
      // Cria o registro em HoteGuest com os dados do Guest legado
      guest = await this.prisma.hoteGuest.create({
        data: {
          nome: legacyGuest.name,
          tipoDocumento: legacyGuest.doc_type,
          numeroDocumento: legacyGuest.doc_number,
          email: legacyGuest.email,
          telefone: legacyGuest.phone,
        },
      });
    }
  }
  
  if (!guest) throw new NotFoundException('Hóspede informado não existe');
  guestId = guest.id;
} else if (numero_documento) {
      const docLimpo = numero_documento.replace(/\D/g, '');
      let guest = await this.prisma.hoteGuest.findUnique({ where: { numeroDocumento: docLimpo } });
      if (!guest) {
        if (!hospede_nome) throw new BadRequestException('Nome do hóspede é obrigatório para novo cadastro');
        guest = await this.prisma.hoteGuest.create({
          data: {
            nome: hospede_nome,
            tipoDocumento: tipo_documento,
            numeroDocumento: docLimpo,
          },
        });
      }
      guestId = guest.id;
    } else {
      throw new BadRequestException('Forneça hospede_id ou documento do hóspede');
    }

    // Gerar número da reserva (RES-YYYY-XXXX)
    const year = new Date().getFullYear();
    const ultimaReserva = await this.prisma.reservation.findFirst({
      where: { numeroReserva: { startsWith: `RES-${year}-` } },
      orderBy: { numeroReserva: 'desc' },
    });
    let seq = 1;
    if (ultimaReserva) {
      const match = ultimaReserva.numeroReserva.match(/RES-\d{4}-(\d{4})/);
      if (match) seq = parseInt(match[1], 10) + 1;
    }
    const numeroReserva = `RES-${year}-${String(seq).padStart(4, '0')}`;

    // Salvar em transação
    const reservation = await this.prisma.$transaction(async (tx) => {
      const reserva = await tx.reservation.create({
        data: {
          numeroReserva,
          dataEntrada: entrada,
          dataSaida: saida,
          origemReservaId: origem_reserva_id,
          quarto,
          valorTotal: valor_total ?? null,
          formaPagamento: forma_pagamento,
          statusPagamento: status_pagamento,
          pagoEm: status_pagamento === 'pago' && pago_em ? new Date(pago_em) : null,
          meioTransporte: meio_transporte,
          motivoViagem: motivo_viagem,
          hospedeResponsavelId: guestId,
          linkPreCheckin: randomUUID(),
        },
        include: { hospedeResponsavel: true },
      });

      // Vínculo do responsável
      await tx.reservationGuest.create({
        data: {
          reservaId: reserva.id,
          hoteGuestId: guestId,
          situacao: 'AGUARDANDO_CHECKIN',
          responsavel: true,
        },
      });

      return reserva;
    });

    return snakeReservation(reservation);
  }

  // 4. Atualizar reserva (somente status CRIADA)
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body()
    body: {
      data_entrada?: string;
      data_saida?: string;
      quarto?: string;
      meio_transporte?: string;
      motivo_viagem?: string;
      origem_reserva_id?: string;
      valor_total?: number;
      forma_pagamento?: string;
      status_pagamento?: string;
      pago_em?: string;
    },
  ) {
    const reserva = await this.prisma.reservation.findUnique({ where: { id } });
    if (!reserva) throw new NotFoundException('Reserva não encontrada');
    if (reserva.situacao !== 'CRIADA') {
      throw new BadRequestException('Apenas reservas com status CRIADA podem ser editadas');
    }

    const dados: any = {};
    if (body.data_entrada) dados.dataEntrada = new Date(body.data_entrada);
    if (body.data_saida) dados.dataSaida = new Date(body.data_saida);
    if (body.quarto) dados.quarto = body.quarto;
    if (body.meio_transporte) dados.meioTransporte = body.meio_transporte;
    if (body.motivo_viagem) dados.motivoViagem = body.motivo_viagem;
    if (body.origem_reserva_id) dados.origemReservaId = body.origem_reserva_id;
    if (body.valor_total !== undefined) dados.valorTotal = body.valor_total;
    if (body.forma_pagamento) dados.formaPagamento = body.forma_pagamento;
    if (body.status_pagamento) {
      dados.statusPagamento = body.status_pagamento;
      if (body.status_pagamento === 'pago' && body.pago_em) {
        dados.pagoEm = new Date(body.pago_em);
      }
    }

    // Revalidar disponibilidade se mudou datas ou quarto
    const entrada = dados.dataEntrada || reserva.dataEntrada;
    const saida = dados.dataSaida || reserva.dataSaida;
    const quarto = dados.quarto || reserva.quarto;

    if (dados.dataEntrada || dados.dataSaida || dados.quarto) {
      const conflito = await this.prisma.reservation.findFirst({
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
          `Quarto ${quarto} já está reservado de ${conflito.dataEntrada.toISOString().slice(0,10)} a ${conflito.dataSaida.toISOString().slice(0,10)}`,
        );
      }
    }

    const updated = await this.prisma.reservation.update({
      where: { id },
      data: dados,
      include: { hospedeResponsavel: true },
    });

    return snakeReservation(updated);
  }

  // 5. Cancelar reserva
  @Patch(':id/cancel')
  async cancel(@Param('id') id: string) {
    const reserva = await this.prisma.reservation.findUnique({ where: { id } });
    if (!reserva) throw new NotFoundException('Reserva não encontrada');
    if (!['CRIADA', 'EM_ANDAMENTO'].includes(reserva.situacao)) {
      throw new BadRequestException('Reserva não pode ser cancelada no status atual');
    }

    const updated = await this.prisma.reservation.update({
      where: { id },
      data: { situacao: 'CANCELADA', canceledAt: new Date() },
      include: { hospedeResponsavel: true },
    });
    return snakeReservation(updated);
  }

  // 6. Pré‑check‑in (gerar/obter link)
  @Post(':id/pre-checkin')
  async preCheckin(@Param('id') id: string) {
    const reserva = await this.prisma.reservation.findUnique({ where: { id } });
    if (!reserva) throw new NotFoundException('Reserva não encontrada');

    let link = reserva.linkPreCheckin;
    if (!link) {
      link = randomUUID();
      await this.prisma.reservation.update({
        where: { id },
        data: { linkPreCheckin: link },
      });
    }

    // Marca responsável como PRECHECKIN_REALIZADO
    await this.prisma.reservationGuest.updateMany({
      where: { reservaId: id, responsavel: true },
      data: { situacao: 'PRECHECKIN_REALIZADO', preCheckinEm: new Date() },
    });

    return { link_precheckin: link, mensagem: 'Link de pré-check-in gerado/atualizado com sucesso' };
  }

  // =================== GERENCIAR HÓSPEDES (GUESTS) ===================

  // Adicionar hóspede à reserva
  @Post(':id/guests')
  async addGuest(
    @Param('id') id: string,
    @Body() body: { hote_guest_id: string },
  ) {
    const { hote_guest_id } = body;
    if (!hote_guest_id) throw new BadRequestException('hote_guest_id obrigatório');

    const reserva = await this.prisma.reservation.findUnique({ where: { id } });
    if (!reserva) throw new NotFoundException('Reserva não encontrada');

    // Verifica se o hóspede existe
    const guest = await this.prisma.hoteGuest.findUnique({ where: { id: hote_guest_id } });
    if (!guest) throw new NotFoundException('Hóspede não encontrado');

    // Verifica se já está vinculado
    const existente = await this.prisma.reservationGuest.findUnique({
      where: { reservaId_hoteGuestId: { reservaId: id, hoteGuestId: hote_guest_id } },
    });
    if (existente) throw new ConflictException('Hóspede já está nesta reserva');

    await this.prisma.reservationGuest.create({
      data: {
        reservaId: id,
        hoteGuestId: hote_guest_id,
        situacao: 'AGUARDANDO_CHECKIN',
        responsavel: false,
      },
    });

    return { message: 'Hóspede adicionado com sucesso' };
  }

  // Remover hóspede da reserva (exceto responsável)
  @Delete(':id/guests/:guestId')
  async removeGuest(
    @Param('id') id: string,
    @Param('guestId') guestId: string,
  ) {
    const reserva = await this.prisma.reservation.findUnique({ where: { id } });
    if (!reserva) throw new NotFoundException('Reserva não encontrada');

    const vinculo = await this.prisma.reservationGuest.findUnique({
      where: { reservaId_hoteGuestId: { reservaId: id, hoteGuestId: guestId } },
    });
    if (!vinculo) throw new NotFoundException('Hóspede não está vinculado à reserva');
    if (vinculo.responsavel) throw new BadRequestException('Não é possível remover o hóspede responsável');

    await this.prisma.reservationGuest.delete({
      where: { id: vinculo.id },
    });
    return { message: 'Hóspede removido com sucesso' };
  }

  // Atualizar status individual do hóspede (check‑in/check‑out/no‑show)
  @Patch(':id/guests/:guestId/status')
  async updateGuestStatus(
    @Param('id') id: string,
    @Param('guestId') guestId: string,
    @Body() body: { status: string; data_hora?: string },
  ) {
    const { status, data_hora } = body;
    if (!status || !STATUS_VALIDOS_GUEST.includes(status)) {
      throw new BadRequestException('Status inválido. Permitidos: ' + STATUS_VALIDOS_GUEST.join(', '));
    }

    const vinculo = await this.prisma.reservationGuest.findUnique({
      where: { reservaId_hoteGuestId: { reservaId: id, hoteGuestId: guestId } },
    });
    if (!vinculo) throw new NotFoundException('Hóspede não vinculado à reserva');

    const dataAtualizacao: any = {};
    dataAtualizacao.situacao = status;
    if (status === 'CHECKIN_REALIZADO') {
      dataAtualizacao.checkinEm = data_hora ? new Date(data_hora) : new Date();
    } else if (status === 'CHECKOUT_REALIZADO') {
      dataAtualizacao.checkoutEm = data_hora ? new Date(data_hora) : new Date();
    } else if (status === 'NOSHOW') {
      dataAtualizacao.noShowEm = data_hora ? new Date(data_hora) : new Date();
    }

    await this.prisma.reservationGuest.update({
      where: { id: vinculo.id },
      data: dataAtualizacao,
    });

    return { message: `Status do hóspede atualizado para ${status}` };
  }
}