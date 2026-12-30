# Changelog

Todas as mudanças notáveis do projeto **MyKids** serão documentadas neste arquivo.

O formato segue a convenção [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e versionamento semântico.

## [Unreleased]

### Added
- **Fase 1 — Backend Core (PHP 8+ / Hostinger)**:
  - Núcleo da API REST (`backend/public/index.php`, `Autoloader`, `Env`, `Database`, `Request`, `Response`, `Router`, `Jwt`, `Validator`, `DateHelper`, `AuditLogger`, `AuthMiddleware`, `LevelService`).
  - Regras de segurança `.htaccess` bloqueando pastas internas e arquivos `.env`/`.sql` na raiz do subdomínio Hostinger.
  - Endpoints `/api/v1/health`, `/api/v1/auth/*` (register, login, child-login, pin, verify-pin, switch-to-child, me), `/api/v1/family` e `/api/v1/children/*` (CRUD, regenerate-code, dashboard).
  - Scripts CLI `backend/scripts/deploy_ftp.php` e `backend/scripts/migrate.php`, além de templates `.env.example` e `.deploy.env.example`.
- Documentação completa do projeto em `docs/`:
  - Visão do produto, requisitos funcionais, regras de negócio e RNF (`docs/01-visao-e-requisitos.md`)
  - Arquitetura técnica para Hostinger (PHP 8+ e MySQL) e diagrama ER (`docs/02-arquitetura-e-banco-de-dados.md`)
  - Contrato da API REST `/api/v1` (`docs/03-contrato-api.md`)
  - Mapa de telas, fluxos de navegação e diretrizes de UX (`docs/04-telas-e-fluxos-ux.md`)
  - Roadmap em 7 fases e checklist de etapas (`docs/05-roadmap-e-etapas.md`)
  - Guia de GitHub, branches e commits (`docs/06-guia-github-e-fluxo.md`)
  - Diário de etapas (`docs/diario-de-etapas.md`)
- Schema SQL completo para MySQL (`backend/database/schema.sql`) e seed inicial (`backend/database/seed_example.sql`).
- Templates de Issues e Pull Requests em `.github/`.
