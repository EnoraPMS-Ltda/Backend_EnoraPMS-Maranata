# --- ESTÁGIO 1: Build ---
FROM node:22-alpine AS builder

WORKDIR /app

# Copia apenas os arquivos de dependências
COPY package*.json ./
COPY prisma ./prisma/

# Instala todas as dependências (incluindo devDependencies para o build)
RUN npm ci

# Cria uma variável de ambiente falsa APENAS para o build passar
ENV DATABASE_URL="postgresql://usuario:senha@localhost:5432/bancofalso"

# Gera o Prisma Client (Crucial para o seu projeto)
RUN npx prisma generate

# Copia o restante do código e executa o build do NestJS
COPY . .
RUN npm run build
RUN ls -la dist

# Remove dependências de desenvolvimento para aliviar o tamanho da imagem
RUN npm prune --production

# --- ESTÁGIO 2: Execução ---
FROM node:22-alpine AS runner

WORKDIR /app

# Copia apenas o estritamente necessário do estágio de build
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist/
COPY --from=builder /app/prisma ./prisma

EXPOSE 3000

ENV NODE_ENV=production

# Executa as migrações pendentes no banco e inicia o NestJS usando seu script prod
CMD npx prisma migrate deploy && npm run start:prod
