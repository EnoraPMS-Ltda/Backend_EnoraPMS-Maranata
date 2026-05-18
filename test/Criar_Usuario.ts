// ===== Script para criação dos usuários no Sistema =====
import { PrismaClient, Perfil } from '@prisma/client'; 
import * as argon2 from 'argon2'; 

const prisma = new PrismaClient();

async function main() {
  // Hash da senha
  const senhaHash = await argon2.hash("123456"); 

  try {
    const user = await prisma.usuario.create({
      data: {
        nome: "Clara Maria",            
        email: "clara.maria@hotelmaranatampu.com.br",
        senhaHash,
        perfil: Perfil.ADMINISTRADOR                
      }
    });
    
    console.log(`✅ Usuário ${user.nome} criado com sucesso!`);
  } catch (error: unknown) {
    const mensagem = error instanceof Error ? error.message : String(error);
    console.error("❌ Erro ao criar usuário (verifique se o e-mail já existe):", mensagem);
  } finally {
    await prisma.$disconnect();
  }
}

main();