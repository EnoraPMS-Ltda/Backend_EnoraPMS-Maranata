-- CreateEnum
CREATE TYPE "Perfil" AS ENUM ('ADMINISTRADOR', 'GERENTE', 'SUPORTE_TI', 'COLABORADOR');

-- CreateEnum
CREATE TYPE "SituacaoQuarto" AS ENUM ('LIVRE', 'MANUTENCAO', 'RESERVADO', 'OCUPADO', 'LIMPEZA');

-- CreateEnum
CREATE TYPE "StatusReserva" AS ENUM ('CRIADA', 'EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA', 'NOSHOW');

-- CreateEnum
CREATE TYPE "StatusHospede" AS ENUM ('AGUARDANDO_CHECKIN', 'PRECHECKIN_PENDENTE', 'PRECHECKIN_REALIZADO', 'CHECKIN_REALIZADO', 'CHECKOUT_REALIZADO', 'NOSHOW');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "perfil" "Perfil" NOT NULL DEFAULT 'COLABORADOR',

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Quarto" (
    "id" SERIAL NOT NULL,
    "numero" TEXT NOT NULL,

    CONSTRAINT "Quarto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StatusQuarto" (
    "id" SERIAL NOT NULL,
    "quartoId" INTEGER NOT NULL,
    "data" TIMESTAMP(3) NOT NULL,
    "situacao" "SituacaoQuarto" NOT NULL,

    CONSTRAINT "StatusQuarto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Hospede" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "nomeSocial" TEXT,
    "paisNacionalidade" TEXT NOT NULL DEFAULT 'BR',
    "genero" TEXT NOT NULL,
    "dataNascimento" DATE NOT NULL,
    "raca" TEXT,
    "possuiDeficiencia" TEXT NOT NULL DEFAULT 'NAO',
    "tipoDeficiencia" TEXT,
    "tipoDocumento" TEXT NOT NULL DEFAULT 'CPF',
    "numeroDocumento" TEXT NOT NULL,
    "email" TEXT,
    "telefone" TEXT,
    "paisResidencia" TEXT NOT NULL DEFAULT 'BR',
    "cep" TEXT,
    "logradouro" TEXT,
    "numeroEndereco" TEXT,
    "complemento" TEXT,
    "bairro" TEXT,
    "codigoIbgeCidade" TEXT,
    "nomeCidade" TEXT,
    "estado" TEXT,
    "criadoPor" TEXT,
    "atualizadoPor" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Hospede_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reserva" (
    "id" UUID NOT NULL,
    "numeroReserva" TEXT NOT NULL,
    "numeroReservaOta" TEXT,
    "dataEntrada" DATE NOT NULL,
    "dataSaida" DATE NOT NULL,
    "origemReservaId" TEXT NOT NULL DEFAULT 'MEIOHOSPEDAGEM',
    "situacao" "StatusReserva" NOT NULL DEFAULT 'CRIADA',
    "quarto" TEXT NOT NULL,
    "valorTotal" DECIMAL(10,2),
    "formaPagamento" TEXT,
    "statusPagamento" TEXT NOT NULL DEFAULT 'pendente',
    "pagoEm" DATE,
    "meioTransporte" TEXT NOT NULL,
    "motivoViagem" TEXT NOT NULL,
    "linkPreCheckin" TEXT,
    "hospedeResponsavelId" UUID NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,
    "canceladoEm" TIMESTAMP(3),

    CONSTRAINT "Reserva_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReservaHospede" (
    "id" UUID NOT NULL,
    "reservaId" UUID NOT NULL,
    "hospedeId" UUID NOT NULL,
    "situacao" "StatusHospede" NOT NULL DEFAULT 'AGUARDANDO_CHECKIN',
    "responsavel" BOOLEAN NOT NULL DEFAULT false,
    "preCheckinEm" TIMESTAMP(3),
    "checkinEm" TIMESTAMP(3),
    "checkoutEm" TIMESTAMP(3),
    "noShowEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReservaHospede_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Quarto_numero_key" ON "Quarto"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "StatusQuarto_quartoId_data_key" ON "StatusQuarto"("quartoId", "data");

-- CreateIndex
CREATE UNIQUE INDEX "Hospede_numeroDocumento_key" ON "Hospede"("numeroDocumento");

-- CreateIndex
CREATE INDEX "Hospede_email_idx" ON "Hospede"("email");

-- CreateIndex
CREATE INDEX "Hospede_nome_idx" ON "Hospede"("nome");

-- CreateIndex
CREATE INDEX "Hospede_criadoEm_idx" ON "Hospede"("criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "Reserva_numeroReserva_key" ON "Reserva"("numeroReserva");

-- CreateIndex
CREATE INDEX "Reserva_quarto_situacao_dataEntrada_dataSaida_idx" ON "Reserva"("quarto", "situacao", "dataEntrada", "dataSaida");

-- CreateIndex
CREATE INDEX "Reserva_hospedeResponsavelId_idx" ON "Reserva"("hospedeResponsavelId");

-- CreateIndex
CREATE UNIQUE INDEX "ReservaHospede_reservaId_hospedeId_key" ON "ReservaHospede"("reservaId", "hospedeId");

-- AddForeignKey
ALTER TABLE "StatusQuarto" ADD CONSTRAINT "StatusQuarto_quartoId_fkey" FOREIGN KEY ("quartoId") REFERENCES "Quarto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reserva" ADD CONSTRAINT "Reserva_hospedeResponsavelId_fkey" FOREIGN KEY ("hospedeResponsavelId") REFERENCES "Hospede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReservaHospede" ADD CONSTRAINT "ReservaHospede_reservaId_fkey" FOREIGN KEY ("reservaId") REFERENCES "Reserva"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReservaHospede" ADD CONSTRAINT "ReservaHospede_hospedeId_fkey" FOREIGN KEY ("hospedeId") REFERENCES "Hospede"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
