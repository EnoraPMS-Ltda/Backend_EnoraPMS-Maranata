-- CreateTable
CREATE TABLE "lembreteturno" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT,
    "descricao" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lembreteturno_pkey" PRIMARY KEY ("id")
);
