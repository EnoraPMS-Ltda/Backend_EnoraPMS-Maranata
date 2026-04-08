// ===== Script para criação dos usuários no Sistema =====
import { PrismaClient, Role } from '@prisma/client'; 
import * as argon2 from 'argon2'; 

const prisma = new PrismaClient();

async function main() {
  // Hash da senha
  const passwordHash = await argon2.hash("123456"); 

  try {
    const user = await prisma.user.create({
      data: {
        name: "Clara Maria",            
        email: "clara.maria@maranata.com",
        password: passwordHash,       
        role: Role.ADMIN                
      }
    });
    
    console.log(`✅ Usuário ${user.name} criado com sucesso!`);
  } catch (error) {
    console.error("❌ Erro ao criar usuário (verifique se o e-mail já existe):", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();