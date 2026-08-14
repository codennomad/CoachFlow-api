<div align="center">

# ⚙️ CoachFlow API

### Backend REST para o CoachFlow — autenticação por PIN, clientes, planos de treino e biblioteca de exercícios, sobre Fastify + PostgreSQL.

[![Stars](https://img.shields.io/github/stars/codennomad/CoachFlow-api?style=for-the-badge)](https://github.com/codennomad/CoachFlow-api/stargazers)
[![Forks](https://img.shields.io/github/forks/codennomad/CoachFlow-api?style=for-the-badge)](https://github.com/codennomad/CoachFlow-api/network/members)
[![License](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)](./LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/codennomad/CoachFlow-api?style=for-the-badge)](https://github.com/codennomad/CoachFlow-api/commits)
[![Top language](https://img.shields.io/github/languages/top/codennomad/CoachFlow-api?style=for-the-badge)](https://github.com/codennomad/CoachFlow-api)

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify_5-000000?style=for-the-badge&logo=fastify&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)

Frontend companion → **[CoachFlow](https://github.com/codennomad/CoachFlow)**

</div>

---

## 📖 Sobre

**CoachFlow API** é o serviço backend do [CoachFlow](https://github.com/codennomad/CoachFlow), um app de gestão de treinos para personal trainers. É uma API REST enxuta em **Fastify 5 + TypeScript**, com dados em **PostgreSQL** acessados via SQL puro parametrizado (driver `postgres`), validação de entrada com **Zod** e autenticação **single-user por PIN** emitindo tokens **JWT**.

O modelo é intencionalmente simples: **um treinador** (config de linha única), que cadastra **clientes**, monta **planos de treino** com **dias** e **exercícios**, e consulta uma **biblioteca de exercícios** pré-carregada.

> **Por que existe:** dar ao CoachFlow uma persistência real e multi-dispositivo (nuvem) em vez de guardar tudo no navegador — mantendo a operação leve o suficiente para rodar em um container pequeno.

## ✨ Features

- 🔐 **Auth single-user por PIN** — setup inicial cria o treinador + PIN; login/troca de PIN protegidos, hash **bcrypt** (cost 12) e sessão via **JWT** com expiração.
- 👥 **CRUD de clientes** — nome, telefone, e-mail, objetivo, data de nascimento/início, notas e foto (base64).
- 📋 **Planos de treino** — planos por cliente, com dias (rótulo, foco, ordem) e exercícios (séries, reps, notas, ordem), com cascata de exclusão.
- 🏋️ **Biblioteca de exercícios** — listagem por grupo muscular + criação/edição de exercícios customizados; seed com ~80 exercícios em português.
- ✅ **Validação com Zod** em toda entrada.
- 🩺 **Healthcheck** — `GET /health` → `{ ok: true }`.
- 🌐 **CORS** habilitado para o frontend.

## 🛠️ Tech Stack

| Camada | Tecnologia |
|---|---|
| Runtime | **Node.js** (ESM) + **TypeScript** |
| Framework | **Fastify 5** |
| Banco | **PostgreSQL** via driver **`postgres`** (SQL parametrizado) |
| Auth | **@fastify/jwt** + **bcrypt** |
| Validação | **Zod** |
| CORS | **@fastify/cors** |
| Dev | **tsx** (watch) |

## 🏗️ Architecture

```
Fastify app  (src/index.ts)
   ├── @fastify/cors
   ├── @fastify/jwt          → decorator `authenticate` (jwtVerify)
   └── rotas (prefixadas)
        ├── /auth       → status · setup · login · change-pin   (bcrypt + JWT)
        ├── /clients    → CRUD (protegido)
        ├── /workouts   → planos · dias · exercícios (protegido)
        └── /exercises  → biblioteca + grupos (protegido)
              │
              ▼
        PostgreSQL  (src/db.ts — driver `postgres`)
        tabelas: auth_config · clients · workout_plans ·
                 workout_days · workout_exercises · exercises
```

- **Auth:** o setup só é permitido uma vez (config de linha única em `auth_config`). Depois, login por PIN devolve um JWT; rotas de dados exigem `Authorization: Bearer <token>`.
- **Dados:** SQL parametrizado via template tags do driver `postgres` (sem ORM). `updated_at` é mantido por triggers no banco.

## 🔌 API Endpoints

| Método | Rota | Auth | Descrição |
|---|---|:---:|---|
| `GET` | `/health` | — | Healthcheck |
| `GET` | `/auth/status` | — | Se já está configurado + nome do treinador |
| `POST` | `/auth/setup` | — | Setup inicial (nome + PIN) — só uma vez |
| `POST` | `/auth/login` | — | Login por PIN → JWT |
| `POST` | `/auth/change-pin` | ✅ | Troca de PIN (exige PIN atual) |
| `GET` | `/clients` | ✅ | Lista clientes |
| `GET` | `/clients/:id` | ✅ | Cliente + planos |
| `POST` | `/clients` | ✅ | Cria cliente |
| `PATCH` | `/clients/:id` | ✅ | Atualiza cliente |
| `DELETE` | `/clients/:id` | ✅ | Remove cliente (cascata) |
| `GET/POST/PATCH/PUT/DELETE` | `/workouts/*` | ✅ | Planos, dias e exercícios do treino |
| `GET/POST/PATCH/DELETE` | `/exercises/*` | ✅ | Biblioteca de exercícios + `/groups` |

## 🚀 Getting Started

### Pré-requisitos
- Node.js 20+
- PostgreSQL 14+

### Instalação

```bash
git clone https://github.com/codennomad/CoachFlow-api.git
cd CoachFlow-api
npm install
```

### Configuração

Copie o exemplo e ajuste as variáveis:

```bash
cp .env.example .env
```

### Migração + seed

```bash
npm run migrate    # aplica migrations/001_init.sql
npm run seed       # popula a biblioteca de exercícios
```

### Desenvolvimento / produção

```bash
npm run dev        # tsx watch (hot reload)
npm run build      # tsc → dist/
npm start          # node dist/index.js
```

## ⚙️ Environment Variables

| Variável | Descrição | Exemplo |
|---|---|---|
| `PORT` | Porta HTTP | `3003` |
| `HOST` | Host de bind | `0.0.0.0` |
| `DATABASE_URL` | String de conexão PostgreSQL | `postgres://user:password@localhost:5432/coachflow` |
| `JWT_SECRET` | Segredo do JWT (**≥ 32 caracteres, aleatório**) | `troque_por_um_segredo_aleatorio` |
| `JWT_EXPIRES_IN` | Validade do token | `7d` |

> ⚠️ Nunca faça commit do `.env` real. Gere um `JWT_SECRET` forte e único em produção.

## 📁 Project Structure

```
CoachFlow-api/
├── migrations/
│   └── 001_init.sql        # schema (auth_config, clients, plans, days, exercises)
├── scripts/
│   ├── migrate.ts          # roda a migration
│   └── seed.ts             # seed da biblioteca de exercícios (~80 itens)
├── src/
│   ├── db.ts               # conexão PostgreSQL (driver `postgres`)
│   ├── index.ts            # bootstrap Fastify + registro de rotas
│   └── routes/
│       ├── auth.ts         # status, setup, login, change-pin
│       ├── clients.ts      # CRUD de clientes
│       ├── workouts.ts     # planos / dias / exercícios
│       └── exercises.ts    # biblioteca de exercícios
├── .env.example
├── package.json
└── tsconfig.json
```

## 📸 Screenshots

> Screenshots coming soon.

## 📝 License

Distribuído sob a licença **MIT**. Veja [`LICENSE`](./LICENSE) para mais informações.

---

<div align="center">
Feito com 💜 — parte da frota <a href="https://github.com/codennomad">codennomad</a>.
</div>
