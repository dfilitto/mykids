# Diário de Etapas — MyKids

Registro cronológico de decisões, entregas e avanços do projeto.

---

## 2026-12-30 — Fase 0: Fundação, Documentação e Modelagem

### Decisões Definidas com o Product Owner
- **App Mobile**: React Native + Expo (JavaScript, sem TypeScript) em app único com Modo Responsável e Modo Criança.
- **Acesso Infantil Duplo**: suporte tanto para celular próprio da criança (login por código gerado pelo responsável) quanto para uso no celular do responsável (troca rápida com retorno protegido por PIN de 4 dígitos).
- **Backend**: API REST em **PHP 8+** compatível com hospedagem compartilhada da Hostinger + **MySQL (InnoDB / utf8mb4)**.
- **Escopo da Fase 1 (MVP + Extras)**: contas, tarefas avulsas e recorrentes, envio com foto em baixa resolução, aprovação/reprovação com feedback e reenvio no mesmo dia, XP/níveis/prêmios, coins e resgate de mesada, cofrinho de metas, extrato financeiro detalhado e notificações push (Expo Push).
- **Privacidade de Fotos**: exclusão imediata no servidor após aprovação/reprovação + Cron Job diário para exclusão após 15 dias; exibição de imagem padrão embutida no app quando removida.
- **Repositório**: Monorepo (`mobile/`, `backend/`, `docs/`) controlado via GitHub.

### Entregas Realizadas
- Criada documentação completa em `docs/` (`01` a `06`).
- Criado schema MySQL completo em `backend/database/schema.sql` (13 tabelas normalizadas, índices e FKs) e `backend/database/seed_example.sql`.
- Configurados `.gitignore`, `README.md`, `CHANGELOG.md` e templates `.github/` para Issues e Pull Requests.
- Repositório Git local inicializado na branch `main`.

### Próximo Passo
- Conectar repositório remoto no GitHub (criar Milestones e Issues da Fase 1) e iniciar a **Fase 1 — Backend Core em PHP 8+**.

---

## 2026-12-30 — Fase 1: Backend Core em PHP 8+ e Deploy FTP Hostinger

### Entregas Realizadas
- Repositório remoto conectado em `https://github.com/dfilitto/mykids.git` (branches `main` e `develop`).
- Estruturado núcleo da API REST em PHP 8+ sem dependências externas obrigatórias (`backend/src/Core/`, `backend/public/index.php`, autoloader PSR-4 próprio, `Env`, `Database` PDO, `Router`, `Jwt` HS256, `AuthMiddleware` e `LevelService`).
- Configurada proteção em camadas via `.htaccess` na Hostinger (bloqueio de acesso web direto a `.env`, `src/`, `storage/`, `database/`, `scripts/` e repasse do header `Authorization`).
- Implementados endpoints de **Health Check**, **Autenticação** (cadastro, login responsável, login infantil por código `MK-XXXXXX`, PIN de modo compartilhado, troca para modo criança e `/auth/me` com relógio oficial do servidor), **Família** e **Filhos** (CRUD, regeneração de código com revogação de sessões antigas e dashboard completo).
- Criado script de deploy automatizado via FTP (`backend/scripts/deploy_ftp.php`) utilizando credenciais locais ignoradas pelo Git (`backend/.deploy.env` e `backend/.env`), e realizado o primeiro deploy completo (27 arquivos) no servidor Hostinger.

### Próximo Passo
- Importar `backend/database/schema.sql` no banco MySQL da Hostinger, validar `GET /api/v1/health` no subdomínio real e iniciar a **Fase 2 — Backend Tarefas, Fotos e Gamificação**.

---

## 2026-12-30 — Fases 2 e 3: Backend API v1.0.0 Completo e No Ar na Hostinger

### Entregas Realizadas
- Aplicado `backend/database/schema.sql` automaticamente no MySQL da Hostinger (`u898044484_mykids` — 13 tabelas criadas e verificadas em `https://mykids.dfilitto.com.br/api/v1/health`).
- Implementados serviços `PhotoStorageService` (validação MIME/tamanho, storage privado, exclusão segura), `ScheduleService` (recorrência `once`/`daily`/`weekly_days` + trava de interação somente no dia atual no fuso da família) e `PushService` (Expo Push API via `cURL`).
- Implementados controllers `TaskController`, `ExecutionController` (exclusão imediata da foto na validação, `410 Gone` para placeholder no app, XP/nível/prêmios/streak transacionais), `RewardController`, `FinanceController` (extrato paginado, bônus manual, resgate de mesada com estorno e cofrinho de metas) e `DeviceController`.
- Criado Cron Job CLI `backend/cron/cleanup_photos.php` (protegido contra acesso HTTP `403`) para limpeza automática de fotos pendentes com mais de 15 dias.
- Deploy completo da API v1.0.0 (36 arquivos) via FTP em `https://mykids.dfilitto.com.br`.

### Próximo Passo
- Iniciar a **Fase 4 — Aplicativo Mobile em React Native + Expo (JavaScript)** conectado diretamente em `https://mykids.dfilitto.com.br/api/v1`.
