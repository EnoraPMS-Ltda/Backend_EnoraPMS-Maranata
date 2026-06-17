import { IsString, IsNumber, IsEnum, IsOptional, IsNotEmpty, IsUUID } from 'class-validator';
import { TipoTransacao } from '@prisma/client';

export class CreateTransactionDto {
  @IsNotEmpty()
  @IsString()
  descricao!: string;

  @IsNotEmpty()
  @IsNumber()
  valor!: number;

  @IsNotEmpty()
  @IsString()
  metodo!: string;

  @IsNotEmpty()
  @IsEnum(TipoTransacao)
  tipo!: TipoTransacao;

  @IsOptional()
  @IsUUID()
  reservaId?: string;
}

<<<<<<< HEAD
export class CreateTurnReminderDto {
  @IsNotEmpty()
  @IsString()
  titulo!: string;

  @IsNotEmpty()
  @IsString()
  descricao!: string;
=======
export class HotelStatusResponseDto {
  checkIns!: number;
  checkOuts!: number;
  ocupacao!: number;
>>>>>>> 3b34730 (Adiciona rota para obter status do hotel e implementa lógica de contagem de check-ins e check-outs)
}