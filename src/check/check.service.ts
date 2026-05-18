import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StatusHospede, StatusReserva } from '@prisma/client';

@Injectable()
export class CheckService {
  private readonly logger = new Logger(CheckService.name);

  constructor(private prisma: PrismaService) {}

  // ----------------------------------------------------------
  // Transições de status auditadas e acopladas ao Schema
  // ----------------------------------------------------------

  async preCheckin(hospedeId: string, operador: string = 'Usuario Desconecido') {
    const guest = await this.findReservationGuestOrFail(hospedeId);

    if (guest.situacao === StatusHospede.PRECHECKIN_REALIZADO) {
      throw new BadRequestException('Pré-check-in já realizado.');
    }
    if (
      guest.situacao !== StatusHospede.AGUARDANDO_CHECKIN &&
      guest.situacao !== StatusHospede.PRECHECKIN_PENDENTE
    ) {
      throw new BadRequestException(
        'Pré-check-in não permitido no status atual.',
      );
    }

    const updated = await this.prisma.reservaHospede.update({
      where: { id: hospedeId },
      data: {
        situacao: StatusHospede.PRECHECKIN_REALIZADO,
        preCheckinEm: new Date(),
      },
      include: this.guestInclude(),
    });

    this.logger.log(
      `[AUDITORIA] Ação: PRÉ_CHECKIN | Operador: [${operador}] | Status: SUCESSO | Reserva: [${updated.reserva.numeroReserva}] | Hóspede: [${updated.hospede.nome}]`,
    );

    await this.avaliarSituacaoReserva(updated.reservaId);
    return updated;
  }

  async checkin(hospedeId: string, operador: string = 'Usuario Desconhecido') {
    const guest = await this.findReservationGuestOrFail(hospedeId);

    if (guest.situacao === StatusHospede.CHECKIN_REALIZADO) {
      throw new BadRequestException('Check-in já foi realizado.');
    }
    if (
      guest.situacao !== StatusHospede.PRECHECKIN_PENDENTE &&
      guest.situacao !== StatusHospede.PRECHECKIN_REALIZADO &&
      guest.situacao !== StatusHospede.AGUARDANDO_CHECKIN 
    ) {
      throw new BadRequestException(
        'Check-in não permitido no status atual.',
      );
    } 

    const updated = await this.prisma.reservaHospede.update({
      where: { id: hospedeId },
      data: {
        situacao: StatusHospede.CHECKIN_REALIZADO,
        checkinEm: new Date(),
      },
      include: this.guestInclude(),
    });

    this.logger.log(
      `[AUDITORIA] Ação: CHECKIN_EFETUADO | Operador: [${operador}] | Status: SUCESSO | Quarto: [${updated.reserva.quarto}] | Hóspede: [${updated.hospede.nome}]`,
    );

    await this.avaliarSituacaoReserva(updated.reservaId);
    return updated;
  }

  async checkout(hospedeId: string, operador: string = 'Usuario Desconhecido') {
    const guest = await this.findReservationGuestOrFail(hospedeId);

    if (guest.situacao === StatusHospede.CHECKOUT_REALIZADO) {
      throw new BadRequestException('Check-out já foi realizado.');
    }
    if (guest.situacao !== StatusHospede.CHECKIN_REALIZADO) {
      throw new BadRequestException(
        'Check-out não permitido sem check-in.',
      );
    }

    const updated = await this.prisma.reservaHospede.update({
      where: { id: hospedeId },
      data: {
        situacao: StatusHospede.CHECKOUT_REALIZADO,
        checkoutEm: new Date(),
      },
      include: this.guestInclude(),
    });

    this.logger.log(
      `[AUDITORIA] Ação: CHECKOUT_EFETUADO | Operador: [${operador}] | Status: SUCESSO | Quarto: [${updated.reserva.quarto}] | Hóspede: [${updated.hospede.nome}]`,
    );

    await this.avaliarSituacaoReserva(updated.reservaId);
    return updated;
  }

  async noShow(hospedeId: string, operador: string = 'Usuario Desconecido') {
    const guest = await this.findReservationGuestOrFail(hospedeId);

    if (guest.situacao === StatusHospede.NOSHOW) {
      throw new BadRequestException('Hóspede já está como No-show.');
    }
    if (
      guest.situacao !== StatusHospede.PRECHECKIN_PENDENTE &&
      guest.situacao !== StatusHospede.PRECHECKIN_REALIZADO
    ) {
      throw new BadRequestException(
        'No-show não permitido no status atual.',
      );
    }

    const reserva = await this.prisma.reserva.findUnique({
      where: { id: guest.reservaId },
    });
    if (!reserva) {
      throw new NotFoundException('Reserva não encontrada.');
    }

    const hoje = this.inicioDoDia(new Date());
    const dataEntrada = this.inicioDoDia(reserva.dataEntrada);
    const limite = new Date(dataEntrada);
    limite.setDate(limite.getDate() + 1);

    if (hoje > limite) {
      throw new BadRequestException(
        'No-show não permitido após a data limite (entrada + 1 dia).',
      );
    }

    const updated = await this.prisma.reservaHospede.update({
      where: { id: hospedeId },
      data: {
        situacao: StatusHospede.NOSHOW,
        noShowEm: new Date(),
      },
      include: this.guestInclude(),
    });

    this.logger.log(
      `[AUDITORIA] Ação: NOSHOW_REGISTRADO | Operador: [${operador}] | Status: SUCESSO | Reserva: [${updated.reserva.numeroReserva}] | Hóspede: [${updated.hospede.nome}]`,
    );

    await this.avaliarSituacaoReserva(updated.reservaId);
    return updated;
  }

  // ----------------------------------------------------------
  // Consultas (BFF) adaptadas para os relacionamentos em PT
  // ----------------------------------------------------------

  async getHospedeStatus(hospedeId: string) {
    const guest = await this.prisma.reservaHospede.findUnique({
      where: { id: hospedeId },
      select: {
        id: true,
        situacao: true,
        preCheckinEm: true,
        checkinEm: true,
        checkoutEm: true,
        noShowEm: true,
        responsavel: true,
        hospede: {
          select: { nome: true, numeroDocumento: true },
        },
      },
    });

    if (!guest) {
      throw new NotFoundException('Hóspede não encontrado na reserva.');
    }
    return guest;
  }

  async searchGuests(query: string) {
    if (!query || query.trim().length < 2) {
      return [];
    }

    const term = query.trim();

    const guests = await this.prisma.reservaHospede.findMany({
      where: {
        hospede: {
          nome: {
            contains: term,
            mode: 'insensitive',
          },
        },
        situacao: {
          in: [
            StatusHospede.AGUARDANDO_CHECKIN,
            StatusHospede.PRECHECKIN_PENDENTE,
            StatusHospede.PRECHECKIN_REALIZADO,
            StatusHospede.CHECKIN_REALIZADO,
          ],
        },
      },
      select: {
        id: true,
        hospede: { select: { nome: true } },
        reserva: {
          select: { id: true, numeroReserva: true },
        },
      },
      take: 10,
    });

    return guests.map((g) => ({
      nome: g.hospede.nome,
      numeroReserva: g.reserva.numeroReserva,
      reserva_id: g.reserva.id,
    }));
  }

  async getAtrasos() {
    const hoje = this.inicioDoDia(new Date());

    const reservasVencidas = await this.prisma.reserva.findMany({
      where: {
        situacao: StatusReserva.EM_ANDAMENTO,
        dataSaida: { lt: hoje },
      },
      select: {
        id: true,
        numeroReserva: true,
        dataSaida: true,
        quarto: true,
        statusPagamento: true,
        valorTotal: true,
        hospedes: {
          include: {
            hospede: { select: { nome: true } },
          },
        },
      },
    });

    return reservasVencidas
      .map((reserva) => {
        const pendentes = reserva.hospedes.filter(
          (h) => h.situacao === StatusHospede.CHECKIN_REALIZADO,
        );
        if (pendentes.length === 0) return null;

        const hospedeResponsavel = reserva.hospedes.find((h) => h.responsavel);
        const diasAtraso = Math.floor(
          (hoje.getTime() - new Date(reserva.dataSaida).getTime()) /
            (1000 * 60 * 60 * 24),
        );

        return {
          reserva_id: reserva.id,
          numero_reserva: reserva.numeroReserva,
          quarto: reserva.quarto,
          hospede_responsavel: hospedeResponsavel?.hospede?.nome ?? 'N/D',
          data_saida: reserva.dataSaida.toISOString().slice(0, 10),
          diasAtraso,
          status_pagamento: reserva.statusPagamento,
          valor_total: reserva.valorTotal ? Number(reserva.valorTotal) : 0, // Converte Decimal do Prisma com segurança
          pendentesCheckout: pendentes.length,
          totalHospedes: reserva.hospedes.length,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.diasAtraso - a.diasAtraso);
  }

  // ----------------------------------------------------------
  // Métodos auxiliares privados alinhados ao Modelo Prisma
  // ----------------------------------------------------------

  private async findReservationGuestOrFail(id: string) {
    const guest = await this.prisma.reservaHospede.findUnique({
      where: { id },
    });
    if (!guest) {
      throw new NotFoundException('Hóspede não encontrado na reserva.');
    }
    return guest;
  }

  private guestInclude() {
    return {
      reserva: true,
      hospede: { select: { nome: true, numeroDocumento: true } },
    };
  }

  private inicioDoDia(date: Date): Date {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  private async avaliarSituacaoReserva(reservaId: string) {
    const reservation = await this.prisma.reserva.findUnique({
      where: { id: reservaId },
      include: { hospedes: true },
    });
    if (!reservation || reservation.hospedes.length === 0) return;

    const todos = reservation.hospedes;
    const todosFinalizados = todos.every(
      (h) =>
        h.situacao === StatusHospede.CHECKOUT_REALIZADO ||
        h.situacao === StatusHospede.NOSHOW,
    );

    if (todosFinalizados) {
      const algumCheckout = todos.some(
        (h) => h.situacao === StatusHospede.CHECKOUT_REALIZADO,
      );
      const novoStatus = algumCheckout
        ? StatusReserva.CONCLUIDA
        : StatusReserva.NOSHOW;

      if (reservation.situacao !== novoStatus) {
        await this.prisma.reserva.update({
          where: { id: reservaId },
          data: { situacao: novoStatus },
        });
      }
      return;
    }

    if (reservation.situacao === StatusReserva.CRIADA) {
      const alguemCheckin = todos.some(
        (h) => h.situacao === StatusHospede.CHECKIN_REALIZADO,
      );
      if (alguemCheckin) {
        await this.prisma.reserva.update({
          where: { id: reservaId },
          data: { situacao: StatusReserva.EM_ANDAMENTO },
        });
      }
    }
  }
}