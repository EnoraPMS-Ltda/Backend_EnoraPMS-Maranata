// ===== Script para criação dos usuarios no Sistema =====
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2'; 

const prisma = new PrismaClient();

async function main() {
  // O Argon2 gera o hash de forma assíncrona. 
  // Não precisa passar o número "10" (salt rounds), ele já usa o padrão seguro.
  const senhaHash = await argon2.hash("123456"); 

  try {
    const usuario = await prisma.usuario.create({
      data: {
        nome: "Clara Maria",
        email: "clara.maria@solimoes.com",
        senha: senhaHash,
        perfil: "Administrador"
      }
    });
    console.log(`✅ Usuário ${usuario.nome} criado com sucesso!`);
  } catch (error) {
    console.error("❌ Erro ao criar usuário (verifique se o e-mail já existe):", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();