import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CriarPessoaDto, AtualizarPessoaDto } from './dto';
import { Prisma, Hospede } from '@prisma/client';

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

    const exists = await this.prisma.hospede.findUnique({ where: { numeroDocumento: docNumber } });
    if (exists) {
      throw new ConflictException('CPF ou Passaporte já encontra-se cadastrado no sistema');
    }

    const data = this.mapToCreateData(pessoa, docNumber, cpfSolicitante);
    const guest = await this.prisma.hospede.create({ data });

    this.logger.log(
      `[AUDITORIA] Ação: REGISTRO_HÓSPEDE | Operador: [${cpfSolicitante}] | Status: SUCESSO | ID Gerado: [${guest.id}] | Nome: [${guest.nome}] | Documento: [${guest.tipoDocumento}: ${guest.numeroDocumento}]`
    );

    return { pessoa_id: guest.id };
  }

  async findAll(): Promise<Hospede[]> {
    return this.prisma.hospede.findMany({ orderBy: { criadoEm: 'desc' } });
  }

  async findOne(id: string): Promise<Hospede> {
    const guest = await this.prisma.hospede.findUnique({ where: { id } });
    if (!guest) {
      throw new NotFoundException('Hóspede não encontrado no banco de dados');
    }
    return guest;
  }

  async update(
    id: string,
    dto: AtualizarPessoaDto,
    cpfSolicitante: string = 'Usuario Desconhecido',
  ): Promise<{ pessoa_id: string }> {
    await this.findOne(id);
    const updateData: any = {};

    if (dto.pessoa) {
      const { pessoa } = dto;

      if (pessoa.documento_id) {
        const newDocNumber = this.sanitizeString(pessoa.documento_id.numero_documento);
        if (!newDocNumber) {
          throw new BadRequestException('Número do documento inválido');
        }
        
        const duplicate = await this.prisma.hospede.findFirst({
          where: { numeroDocumento: newDocNumber, NOT: { id } }
        });
        if (duplicate) {
          throw new ConflictException('O documento informado já pertence a outro hóspede');
        }
        updateData.numeroDocumento = newDocNumber;
        updateData.tipoDocumento = pessoa.documento_id.tipo_documento_id;
      }

      this.applyUpdateFields(updateData, pessoa);
    }

    updateData.atualizadoPor = cpfSolicitante;

    const updated = await this.prisma.hospede.update({
      where: { id },
      data: updateData,
    });

    const propriedadesAlteradas = Object.keys(updateData).filter(key => key !== 'atualizadoPor');
    this.logger.log(
      `[AUDITORIA] Ação: ALTERAÇÃO_HÓSPEDE | Operador: [${cpfSolicitante}] | Status: SUCESSO | Registro Alvo: ID [${id}] - Nome: [${updated.nome}] | Propriedades Atualizadas: [${propriedadesAlteradas.join(', ')}]`
    );

    return { pessoa_id: updated.id };
  }

  async remove(id: string): Promise<{ message: string }> {
    try {
      const deleted = await this.prisma.hospede.delete({ where: { id } });
      
      this.logger.warn(
        `[AUDITORIA] Ação: EXPURGO_HÓSPEDE | Operador: SYSTEM_CLEANUP | Status: EXECUTADO | Registro Excluído: ID [${id}] - Nome: [${deleted.nome}]`
      );
      
      return { message: 'Hóspede removido com sucesso' };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Hóspede não encontrado para remoção');
      }
      throw error;
    }
  }

  // -------- Camada de Mapeamento (DTO) -> Novo (Schema Prisma) --------

  private mapToCreateData(pessoa: any, docNumber: string, createdBy: string): Prisma.HospedeCreateInput {
    return {
      nome: this.sanitizeString(pessoa.nome)!,
      nomeSocial: this.sanitizeNullableString(pessoa.nome_social),
      paisNacionalidade: pessoa.PaisNacionalidade_id || 'BR',
      genero: pessoa.genero_id,
      dataNascimento: new Date(`${pessoa.data_nascimento}T00:00:00.000Z`),
      raca: pessoa.raca_id || null,
      possuiDeficiencia: pessoa.deficiencia_id || 'NAO',
      tipoDeficiencia: pessoa.deficiencia_id === 'NAO' ? null : (pessoa.tipo_deficiencia_id || null),
      tipoDocumento: pessoa.documento_id.tipo_documento_id,
      numeroDocumento: docNumber,
      email: this.sanitizeNullableString(pessoa.contato?.email),
      telefone: this.sanitizeNullableString(pessoa.contato?.telefone),
      paisResidencia: pessoa.contato?.PaisResidencia_id || 'BR',
      cep: this.sanitizeNullableString(pessoa.contato?.cep),
      logradouro: this.sanitizeNullableString(pessoa.contato?.logradouro),
      numeroEndereco: this.sanitizeNullableString(pessoa.contato?.numero),
      complemento: this.sanitizeNullableString(pessoa.contato?.complemento),
      bairro: this.sanitizeNullableString(pessoa.contato?.bairro),
      codigoIbgeCidade: this.sanitizeNullableString(pessoa.contato?.cidade_id),
      nomeCidade: this.sanitizeNullableString(pessoa.contato?.cidade_nome), 
      estado: this.sanitizeNullableString(pessoa.contato?.estado_id),
      criadoPor: createdBy,
    };
  }

  private applyUpdateFields(data: any, pessoa: any) {
    if (pessoa.nome !== undefined) data.nome = this.sanitizeString(pessoa.nome);
    
    // CORREÇÃO: Campos anuláveis passam pelo novo higienizador (Vazio vira NULL)
    if (pessoa.nome_social !== undefined) data.nomeSocial = this.sanitizeNullableString(pessoa.nome_social);
    if (pessoa.PaisNacionalidade_id !== undefined) data.paisNacionalidade = pessoa.PaisNacionalidade_id;
    if (pessoa.genero_id !== undefined) data.genero = pessoa.genero_id;
    if (pessoa.data_nascimento !== undefined) data.dataNascimento = new Date(`${pessoa.data_nascimento}T00:00:00.000Z`);
    if (pessoa.raca_id !== undefined) data.raca = this.sanitizeNullableString(pessoa.raca_id);
    
    // CORREÇÃO DINÂMICA: Se mudar deficiência para 'NAO', limpa obrigatoriamente o tipoDeficiencia
    if (pessoa.deficiencia_id !== undefined) {
      data.possuiDeficiencia = pessoa.deficiencia_id;
      if (pessoa.deficiencia_id === 'NAO') {
        data.tipoDeficiencia = null;
      }
    }
    
    // Só processa a alteração de texto do tipo de deficiência se não foi limpo pela regra de cima
    if (pessoa.tipo_deficiencia_id !== undefined && data.tipoDeficiencia !== null) {
      data.tipoDeficiencia = this.sanitizeNullableString(pessoa.tipo_deficiencia_id);
    }

    if (pessoa.contato) {
      const c = pessoa.contato;
      if (c.email !== undefined) data.email = this.sanitizeNullableString(c.email);
      if (c.telefone !== undefined) data.telefone = this.sanitizeNullableString(c.telefone);
      if (c.PaisResidencia_id !== undefined) data.paisResidencia = c.PaisResidencia_id;
      if (c.cep !== undefined) data.cep = this.sanitizeNullableString(c.cep);
      if (c.logradouro !== undefined) data.logradouro = this.sanitizeNullableString(c.logradouro);
      if (c.numero !== undefined) data.numeroEndereco = this.sanitizeNullableString(c.numero);
      if (c.complemento !== undefined) data.complemento = this.sanitizeNullableString(c.complemento);
      if (c.bairro !== undefined) data.bairro = this.sanitizeNullableString(c.bairro);
      if (c.cidade_id !== undefined) data.codigoIbgeCidade = this.sanitizeNullableString(c.cidade_id);
      if (c.cidade_nome !== undefined) data.nomeCidade = this.sanitizeNullableString(c.cidade_nome);
      if (c.estado_id !== undefined) data.estado = this.sanitizeNullableString(c.estado_id);
    }
  }

  // Higienizador obrigatório para campos NÃO opcionais (mantém comportamento original)
  private sanitizeString(value?: string): string | undefined {
    if (value === null || value === undefined) return undefined;
    const str = value.trim();
    return str || undefined;
  }

  // NOVO MÉTODOS AUXILIAR: Transforma strings vazias vindas do formulário limpo em NULL para o Prisma expurgar do Banco
  private sanitizeNullableString(value?: string | null): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const str = value.trim();
    return str || null;
  }
}