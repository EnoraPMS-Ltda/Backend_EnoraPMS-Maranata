-- AlterTable
ALTER TABLE "Reserva" ADD COLUMN     "canceladoPorId" INTEGER;

-- AddForeignKey
ALTER TABLE "Reserva" ADD CONSTRAINT "Reserva_canceladoPorId_fkey" FOREIGN KEY ("canceladoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
