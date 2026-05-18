import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Gera o array automaticamente de '01' a '33' para evitar código repetitivo
  const quartos = Array.from({ length: 33 }, (_, i) => ({
    numero: String(i + 1).padStart(2, '0'),
  }));

  console.log('Iniciando o seed de Quartos...');

  // createMany com skipDuplicates é a abordagem mais segura. 
  // Impede que o banco quebre com erro de "Unique constraint" se o script rodar duas vezes.
  await prisma.quarto.createMany({
    data: quartos,
    skipDuplicates: true, 
  });

  console.log('✅ 33 quartos sincronizados com sucesso.');
}

main()
  .catch((e) => {
    console.error('❌ Erro ao popular o banco de dados:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });