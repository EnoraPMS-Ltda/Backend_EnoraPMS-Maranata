import { IsNotEmpty, IsString, IsOptional, IsNumber, IsEnum, IsDateString } from 'class-validator';

export class BuscarHospedeDto {
  @IsString()
  @IsNotEmpty({ message: 'O tipo de documento é obrigatório.' })
  tipo_documento!: string;

  @IsString()
  @IsNotEmpty({ message: 'O número do documento é obrigatório.' })
  numero_documento!: string;
}

export class CriarReservaDto {
  @IsString()
  @IsOptional()
  hospede_id?: string;

  @IsString()
  @IsOptional()
  hospede_nome?: string;

  @IsString()
  @IsOptional()
  tipo_documento?: string;

  @IsString()
  @IsOptional()
  numero_documento?: string;

  @IsDateString({}, { message: 'Data de entrada inválida.' })
  @IsNotEmpty()
  data_entrada!: string;

  @IsDateString({}, { message: 'Data de saída inválida.' })
  @IsNotEmpty()
  data_saida!: string;

  @IsString()
  @IsNotEmpty({ message: 'O quarto é obrigatório.' })
  quarto!: string;

  @IsString()
  @IsNotEmpty()
  meio_transporte!: string;

  @IsString()
  @IsNotEmpty()
  motivo_viagem!: string;

  @IsString()
  @IsOptional()
  origem_reserva_id?: string;

  @IsNumber()
  @IsOptional()
  valor_total?: number;

  @IsString()
  @IsOptional()
  forma_pagamento?: string;

  @IsString()
  @IsOptional()
  status_pagamento?: string;

  @IsDateString()
  @IsOptional()
  pago_em?: string;
}

export class AtualizarReservaDto {
  @IsString()
  @IsOptional()
  hospede_id?: string;

  @IsDateString()
  @IsOptional()
  data_entrada?: string;

  @IsDateString()
  @IsOptional()
  data_saida?: string;

  @IsString()
  @IsOptional()
  quarto?: string;

  @IsString()
  @IsOptional()
  meio_transporte?: string;

  @IsString()
  @IsOptional()
  motivo_viagem?: string;

  @IsString()
  @IsOptional()
  origem_reserva_id?: string;

  @IsNumber()
  @IsOptional()
  valor_total?: number;

  @IsString()
  @IsOptional()
  forma_pagamento?: string;

  @IsString()
  @IsOptional()
  status_pagamento?: string;

  @IsDateString()
  @IsOptional()
  pago_em?: string;
}

export class VincularHospedeDto {
  @IsString()
  @IsNotEmpty({ message: 'O ID do hóspede é obrigatório.' })
  hote_guest_id!: string;
}

export class AtualizarStatusHospedeDto {
  @IsString()
  @IsNotEmpty()
  status!: string;

  @IsDateString()
  @IsOptional()
  data_hora?: string;
}