import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsIn,
  IsEmail,
  IsDateString,
  MinLength,
  Matches,
  ValidateNested,
  ValidateIf,
  Length,
  registerDecorator,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PartialType } from '@nestjs/mapped-types';

/** === Validador customizado de CPF === */
@ValidatorConstraint({ async: false })
export class IsCPFValidConstraint implements ValidatorConstraintInterface {
  validate(cpf: string) {
    if (!cpf) return false;
    // Remove qualquer caractere não numérico
    cpf = cpf.replace(/[^\d]/g, '');
    if (cpf.length !== 11) return false;
    // Rejeita sequências de dígitos repetidos
    if (/^(\d)\1{10}$/.test(cpf)) return false;

    let sum = 0;
    for (let i = 0; i < 9; i++) sum += parseInt(cpf.charAt(i)) * (10 - i);
    let digit = 11 - (sum % 11);
    if (digit > 9) digit = 0;
    if (digit !== parseInt(cpf.charAt(9))) return false;

    sum = 0;
    for (let i = 0; i < 10; i++) sum += parseInt(cpf.charAt(i)) * (11 - i);
    digit = 11 - (sum % 11);
    if (digit > 9) digit = 0;
    if (digit !== parseInt(cpf.charAt(10))) return false;

    return true;
  }

  defaultMessage() {
    return 'CPF inválido';
  }
}

// Decorator que aplica a validação customizada
export function IsCPFValid(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsCPFValidConstraint,
    });
  };
}

/** === DocumentoDto - representa o nó "documento_id" do JSON. === */
class DocumentoDto {
  @IsString()
  @IsNotEmpty({ message: 'Número do documento é obrigatório' })
  @ValidateIf((o) => o.tipo_documento_id === 'CPF')
  @IsCPFValid({ message: 'CPF inválido' })
  numero_documento!: string;

  @IsString()
  @IsIn(['CPF', 'PASSAPORTE'], { message: 'Tipo de documento inválido' })
  tipo_documento_id!: string;
}

/** === ContatoDto - representa o nó "contato" do JSON. === */
class ContatoDto {
  @IsEmail({}, { message: 'Email inválido' })
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  @Matches(/^\d{10,11}$/, { message: 'Telefone deve ter 10 ou 11 dígitos' })
  telefone?: string;

  @IsString()
  @IsOptional()
  PaisResidencia_id?: string;

  @IsString()
  @IsOptional()
  @Matches(/^\d{8}$/, { message: 'CEP deve ter 8 dígitos' })
  cep?: string;

  @IsString()
  @IsOptional()
  logradouro?: string;

  @IsString()
  @IsOptional()
  numero?: string;

  @IsString()
  @IsOptional()
  complemento?: string;

  @IsString()
  @IsOptional()
  bairro?: string;

  @IsString()
  @IsOptional()
  @Matches(/^\d{7}$/, { message: 'Código IBGE deve ter 7 dígitos' })
  cidade_id?: string;
  cidade_nome?: string;

  @IsString()
  @IsOptional()
  @Length(2, 2, { message: 'Estado deve ter 2 caracteres' })
  estado_id?: string;
}

/** === PessoaDto - representa o nó "pessoa" (corpo principal do request). === */
class PessoaDto {
  @IsString()
  @IsNotEmpty({ message: 'Nome é obrigatório' })
  @MinLength(3, { message: 'Nome deve ter no mínimo 3 caracteres' })
  nome!: string;

  @IsString()
  @IsOptional()
  nome_social?: string;

  @IsString()
  @IsOptional()
  PaisNacionalidade_id?: string;

  @IsString()
  @IsNotEmpty({ message: 'Gênero é obrigatório' })
  @IsIn(['HOMEM', 'MULHER', 'OUTRO', 'NAOINFORMADO'], { message: 'Gênero inválido' })
  genero_id!: string;

  @IsDateString({}, { message: 'Data de nascimento inválida' })
  @IsNotEmpty({ message: 'Data de nascimento é obrigatória' })
  data_nascimento!: string;

  @IsString()
  @IsOptional()
  @IsIn(['AMARELA', 'BRANCA', 'INDIGENA', 'PARDA', 'PRETA', 'NAOINFORMAR'], { message: 'Raça inválida' })
  raca_id?: string;

  @IsString()
  @IsOptional()
  @IsIn(['NAO', 'SIM', 'NAOINFORMAR'], { message: 'Opção de deficiência inválida' })
  deficiencia_id?: string;

  // Validação condicional: se deficiencia_id = SIM, tipo_deficiencia_id é obrigatório
  @ValidateIf((o) => o.deficiencia_id === 'SIM')
  @IsString()
  @IsNotEmpty({ message: 'Tipo de deficiência é obrigatório quando deficiência = SIM' })
  @IsIn(['FISICA', 'AUDITIVA_SURDEZ', 'VISUAL', 'INTELECTUAL', 'MULTIPLA'], {
    message: 'Tipo de deficiência inválido',
  })
  tipo_deficiencia_id?: string;

  @ValidateNested()
  @Type(() => DocumentoDto)
  documento_id!: DocumentoDto;

  @ValidateNested()
  @Type(() => ContatoDto)
  contato!: ContatoDto;
}

/**
 * CriarPessoaDto - DTO raiz para criação.
 * Exige exatamente { pessoa: { ... } }
 */

export class CriarPessoaDto {
  @ValidateNested()
  @Type(() => PessoaDto)
  pessoa!: PessoaDto;
}

/**
 * AtualizarPessoaDto - DTO para atualização, usando PartialType.
 * Permite enviar apenas os campos que deseja alterar.
 */
export class AtualizarPessoaDto extends PartialType(CriarPessoaDto) {}