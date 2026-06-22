<p align="center">
  <img src="https://i.pinimg.com/736x/4a/63/c1/4a63c16463a1c4b7395f19c922231e27.jpg" width="200" alt="EnoraPMS Logo">
</p>

<h1 align="center">EnoraPMS - Backend Core</h1>

<p align="center">
  <strong>Motor de Gestão Hoteleira de Alta Disponibilidade</strong><br>
  Construído com NestJS, Prisma ORM e PostgreSQL.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-active-success.svg" />
  <img src="https://img.shields.io/badge/build-passing-brightgreen.svg" />
  <img src="https://img.shields.io/badge/node-%3E%3D18.x-blue.svg" />
  <img src="https://img.shields.io/badge/database-PostgreSQL-blue.svg" />
  <img src="https://img.shields.io/badge/orm-Prisma-2D3748.svg" />
  <img src="https://img.shields.io/badge/license-private-red.svg" />
</p>  

---

## 📚 Navegação Rápida

* [🎯 Visão Geral do Sistema](#-visão-geral-do-sistema)
* [🧱 Stack Tecnológica](#-stack-tecnológica-padrão)
* [⚙️ Configuração](#️-1-configuração-e-instalação)
* [🔐 Variáveis de Ambiente](#-2-variáveis-de-ambiente-env)
* [🗄️ Banco de Dados](#️-3-gestão-do-banco-de-dados-prisma)
* [👤 Usuário Mestre](#-4-criação-do-usuário-mestre-seed)
* [🚀 Inicialização](#-5-inicialização-do-servidor)
* [🏗️ Arquitetura](#️-6-topologia-de-diretórios-arquitetura)

---

## 🎯 Visão Geral do Sistema

O EnoraPMS é a espinha dorsal da gestão operacional de Hotéis, Pousadas e Motéis. Este repositório contém os serviços de retaguarda (Backend) responsáveis por garantir a consistência das regras de negócio, desde a alocação de quartos e gestão de check-ins/check-outs até a auditoria financeira rigorosa em tempo real (Caixa Diário).

---

## 🧱 Stack Tecnológica Padrão

* **Framework:** NestJS (Node.js)
* **Banco de Dados:** PostgreSQL
* **ORM:** Prisma
* **Autenticação:** JWT (JSON Web Tokens) com controle de acesso baseado em funções (RBAC)

---

## ⚙️ 1. Configuração e Instalação

Siga estes passos rigorosamente para garantir que o ambiente local reflita as configurações de produção.

### 📌 Pré-requisitos

* Node.js (versão recomendada: 18.x ou superior)
* Instância PostgreSQL em execução (local ou via Docker)

### 📦 Instalação de Dependências

```bash
# Clone o repositório e instale os pacotes de forma exata
npm install
```

---

## 🔐 2. Variáveis de Ambiente (.env)

O sistema requer configurações de ambiente para se conectar ao banco e assinar os tokens de segurança.

Crie um arquivo `.env` na raiz do projeto ou copie o template:

```bash
cp .env.example .env
```

### 📌 Parâmetros Obrigatórios no `.env`

```env
# URL de Conexão com o Banco de Dados (Formato Prisma)
DATABASE_URL="postgresql://postgres:admin123@localhost:5432/ENR-EnoraPMS"

# Configurações de Segurança do Token JWT
JWT_SECRET="insira_uma_chave_criptografica_forte_e_longa_aqui"
JWT_EXPIRES_IN="8h" # Tempo de expiração da sessão do operador

# Porta do servidor de desenvolvimento
PORT=3000
```

---

## 🗄️ 3. Gestão do Banco de Dados (Prisma)

A integridade do banco de dados é crítica. O EnoraPMS utiliza o Prisma para mapear os modelos. Siga as diretrizes abaixo para evitar a perda catastrófica de dados financeiros ou de reservas.

### 🚀 Setup Inicial (Apenas na Primeira Instalação)

Cria a estrutura de tabelas baseada no `schema.prisma` e executa a migração primária:

```bash
npx prisma migrate dev --name init
```

### 🔄 Sincronização de Rotina (Desenvolvimento Diário)

Se a equipe atualizou o repositório e houve mudanças na estrutura do banco (`schema.prisma` foi alterado):

⚠️ **NUNCA force a exclusão de dados em produção ou bases de teste populadas sem alinhamento prévio.**

#### ✅ Atualizar Tipos do TypeScript (SEMPRE SEGURO)

```bash
npx prisma generate
```

#### ✅ Aplicar novas colunas/tabelas sem perder dados (SEGURO)

```bash
npx prisma db push
```

⚠️ Atenção: Se usar `npx prisma migrate dev` após o setup inicial em uma base com dados, o Prisma pode solicitar a limpeza da base (reset) se houver conflitos de tipagem. Leia os avisos do terminal atentamente.

---

## 👤 4. Criação do Usuário Mestre (Seed)

Para acessar o painel pela primeira vez, é necessário um usuário com privilégios. Execute o script de provisionamento:

```bash
cd test
npx ts-node Criar_Usuario.ts
```

Se o comando for bem-sucedido, nenhuma mensagem de erro será exibida.

### 🔑 Credenciais Padrão (Apenas para Testes Locais)

* **Email:** [clara.maria@hotel.com.br](mailto:clara.maria@hotel.com.br)
* **Senha:** admin123

---

## 🚀 5. Inicialização do Servidor

Com o ambiente pronto, inicie o motor de operações:

```bash
# Modo de Desenvolvimento (Hot-reload ativado - Recomendado)
npm run start:dev

# Modo de Desenvolvimento Padrão
npm run start

# Modo de Produção (Após build)
npm run start:prod
```

---

## 🏗️ 6. Topologia de Diretórios (Arquitetura)

Para manter a base de código escalável, os módulos estão divididos estritamente pelo seu domínio de negócio no diretório `/src`:

```
/auth           -> Lógica de login, emissão de JWT e Guards de segurança (RBAC)
/check          -> Regras de negócio de Check-in, Check-out, No-Show e validações de balcão
/companies      -> Módulo Corporativo (Empresas parceiras e faturamento conveniado)
/dashboard      -> Compilação de métricas de alto nível
/financial      -> Caixa Diário, fluxo de transações manuais e auditoria de reservas pagas
/guests         -> Cadastro geral de hóspedes e histórico
/housekeeping   -> Tarefas de governança, limpeza e controle de liberação de quartos
/maintenance    -> Ordens de serviço para manutenção predial e bloqueios
/reports        -> Extração de relatórios gerenciais e operacionais
/reservations   -> Motor principal de criação, edição e cancelamento de reservas e regras de overbooking
/rooms          -> Inventário de quartos e controle dinâmico de status físicos
/prisma         -> Serviços de injeção e conexão com o banco de dados
```

---

## 📦 Versionamento

Este projeto segue boas práticas de versionamento semântico (SemVer):

* `MAJOR` → mudanças incompatíveis
* `MINOR` → novas funcionalidades
* `PATCH` → correções e melhorias

---

## 🛡️ Status do Projeto

* ✔️ Em desenvolvimento ativo
* ✔️ Estrutura estável
* ✔️ Pronto para expansão modular

---

## 📌 Considerações Finais

Desenvolvido para garantir estabilidade e previsibilidade operacional.

Esta estrutura garante que a sua equipe compreenda não apenas como ligar a máquina, mas também as regras inegociáveis de como não quebrá-la (especialmente a seção 3 referente ao Prisma).

---

<p align="center">
  <strong>EnoraPMS © 2026 - Todos os direitos reservados</strong>
</p>
