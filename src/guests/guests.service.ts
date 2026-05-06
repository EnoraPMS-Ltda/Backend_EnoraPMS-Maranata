import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CriarPessoaDto, AtualizarPessoaDto } from './dto';
import { Prisma, Guest } from '@prisma/client';

@Injectable()
export class GuestsService {
  private readonly logger = new Logger(GuestsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(
    dto: CriarPessoaDto,
    cpfSolicitante: string = 'anonimo',
  ): Promise<{ pessoa_id: string }> {
    const { pessoa } = dto;
    const docNumber = this.sanitizeString(pessoa.documento_id.numero_documento);
    if (!docNumber) {
      throw new BadRequestException('Número do documento inválido');
    }

    // Verifica duplicidade
    const exists = await this.prisma.guest.findUnique({ where: { doc_number: docNumber } });
    if (exists) {
      throw new ConflictException('CPF/Passaporte já cadastrado');
    }

    const data = this.mapToCreateData(pessoa, docNumber, cpfSolicitante);
    const guest = await this.prisma.guest.create({ data });

    this.logger.log(`[AUDITORIA] ${cpfSolicitante} criou pessoa ${guest.id}`); // Melhorar para incluir mais detalhes de quem fez ação, o quê foi feito e quando (timestamp já é automático)
    return { pessoa_id: guest.id };
  }

  async findAll(): Promise<Guest[]> {
    return this.prisma.guest.findMany({ orderBy: { created_at: 'desc' } });
  }

  async findOne(id: string): Promise<Guest> {
    const guest = await this.prisma.guest.findUnique({ where: { id } });
    if (!guest) {
      throw new NotFoundException('Hóspede não encontrado');
    }
    return guest;
  }

  async update(
    id: string,
    dto: AtualizarPessoaDto,
    cpfSolicitante: string = 'anonimo',
  ): Promise<{ pessoa_id: string }> {
    // Verifica existência
    const existing = await this.findOne(id);
    const updateData: any = {};

    if (dto.pessoa) {
      const { pessoa } = dto;

      // Se atualiza documento, valida duplicidade
      if (pessoa.documento_id) {
        const newDocNumber = this.sanitizeString(pessoa.documento_id.numero_documento);
        if (!newDocNumber) {
          throw new BadRequestException('Número do documento inválido');
        }
        const duplicate = await this.prisma.guest.findFirst({
          where: { doc_number: newDocNumber, NOT: { id } }
        });
        if (duplicate) {
          throw new ConflictException('CPF/Passaporte já cadastrado');
        }
        updateData.doc_number = newDocNumber;
        updateData.doc_type = pessoa.documento_id.tipo_documento_id;
      }

      // Mapeia outros campos parciais
      this.applyUpdateFields(updateData, pessoa);
    }

    updateData.updated_by = cpfSolicitante;

    const updated = await this.prisma.guest.update({
      where: { id },
      data: updateData,
    });

    this.logger.log(`[AUDITORIA] ${cpfSolicitante} atualizou pessoa ${id}`);
    return { pessoa_id: updated.id };
  }

  async remove(id: string): Promise<{ message: string }> {
    try {
      await this.prisma.guest.delete({ where: { id } });
      return { message: 'Hóspede removido com sucesso' };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Hóspede não encontrado');
      }
      throw error;
    }
  }

  // -------- helpers --------

  private mapToCreateData(pessoa: any, docNumber: string, createdBy: string): any {
    return {
      name: this.sanitizeString(pessoa.nome),
      social_name: this.sanitizeString(pessoa.nome_social),
      nationality_country: pessoa.PaisNacionalidade_id || 'BR',
      gender: pessoa.genero_id,
      birth_date: new Date(pessoa.data_nascimento),
      race: pessoa.raca_id || null,
      disability: pessoa.deficiencia_id || 'NAO',
      disability_type: pessoa.tipo_deficiencia_id || null,
      doc_number: docNumber,
      doc_type: pessoa.documento_id.tipo_documento_id,
      email: this.sanitizeString(pessoa.contato?.email),
      phone: this.sanitizeString(pessoa.contato?.telefone),
      residence_country: pessoa.contato?.PaisResidencia_id || 'BR',
      zip: this.sanitizeString(pessoa.contato?.cep),
      address: this.sanitizeString(pessoa.contato?.logradouro),
      number: this.sanitizeString(pessoa.contato?.numero),
      complement: this.sanitizeString(pessoa.contato?.complemento),
      neighborhood: this.sanitizeString(pessoa.contato?.bairro),
      city_ibge: this.sanitizeString(pessoa.contato?.cidade_id),
      state: this.sanitizeString(pessoa.contato?.estado_id),
      origin_city: null,
      origin_country: 'BR',
      destination_city: null,
      destination_country: 'BR',
      travel_reason: 'LAZER_FERIAS',
      transport_mean: 'AUTOMOVEL',
      checkin_date: new Date(), // Virá do front? Por enquanto data atual
      checkout_date: new Date(), // Idem
      guests_count: 1,
      created_by: createdBy,
    };
  }

  private applyUpdateFields(data: any, pessoa: any) {
    if (pessoa.nome !== undefined) data.name = this.sanitizeString(pessoa.nome);
    if (pessoa.nome_social !== undefined) data.social_name = this.sanitizeString(pessoa.nome_social);
    if (pessoa.PaisNacionalidade_id !== undefined) data.nationality_country = pessoa.PaisNacionalidade_id;
    if (pessoa.genero_id !== undefined) data.gender = pessoa.genero_id;
    if (pessoa.data_nascimento !== undefined) data.birth_date = new Date(pessoa.data_nascimento);
    if (pessoa.raca_id !== undefined) data.race = pessoa.raca_id;
    if (pessoa.deficiencia_id !== undefined) data.disability = pessoa.deficiencia_id;
    if (pessoa.tipo_deficiencia_id !== undefined) data.disability_type = pessoa.tipo_deficiencia_id;

    if (pessoa.contato) {
      const c = pessoa.contato;
      if (c.email !== undefined) data.email = this.sanitizeString(c.email);
      if (c.telefone !== undefined) data.phone = this.sanitizeString(c.telefone);
      if (c.PaisResidencia_id !== undefined) data.residence_country = c.PaisResidencia_id;
      if (c.cep !== undefined) data.zip = this.sanitizeString(c.cep);
      if (c.logradouro !== undefined) data.address = this.sanitizeString(c.logradouro);
      if (c.numero !== undefined) data.number = this.sanitizeString(c.numero);
      if (c.complemento !== undefined) data.complement = this.sanitizeString(c.complemento);
      if (c.bairro !== undefined) data.neighborhood = this.sanitizeString(c.bairro);
      if (c.cidade_id !== undefined) data.city_ibge = this.sanitizeString(c.cidade_id);
      if (c.estado_id !== undefined) data.state = this.sanitizeString(c.estado_id);
    }
  }

  private sanitizeString(value?: string): string | undefined {
    if (value === null || value === undefined) return undefined;
    const str = value.trim();
    return str || undefined;
  }
}