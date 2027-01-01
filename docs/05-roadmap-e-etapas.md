# 05 — Roadmap, Fases e Controle de Etapas

Este roadmap organiza o desenvolvimento do **MyKids** em **7 fases (Milestones no GitHub)**, cada uma com entregáveis claros, verificáveis e rastreáveis via Issues e Pull Requests.

---

## Visão Geral das Fases (Milestones)

| Fase | Milestone GitHub | Foco Principal | Status |
|---|---|---|---|
| **Fase 0** | `M0: Fundacao & Documentacao` | Requisitos, arquitetura, DER, SQL MySQL, contrato da API, fluxo GitHub | Concluída |
| **Fase 1** | `M1: Backend Core (PHP 8 + MySQL)` | Estrutura da API PHP, Auth (Responsável, Criança, PIN), Família e Filhos | Concluída |
| **Fase 2** | `M2: Backend Tarefas, Fotos & Gamificacao` | Templates/recorrência, agenda semanal, upload/deleção de fotos, revisão, XP/níveis/prêmios | Concluída |
| **Fase 3** | `M3: Backend Financeiro, Push & Cron` | Extrato (ledger), resgate de mesada, cofrinho de metas, Expo Push e Cron 15 dias | Concluída |
| **Fase 4** | `M4: Mobile Base, Auth & Perfis` | Setup Expo (JavaScript + React Navigation), login responsável, login código infantil, modo compartilhado + PIN | Concluída |
| **Fase 5** | `M5: Mobile Tarefas & Fotos` | Painel responsável (criar tarefas + aprovar com foto) e painel criança (hoje/semana + câmera + compressão + placeholder) | Concluída |
| **Fase 6** | `M6: Mobile Gamificacao & Finanças` | Níveis/XP/Prêmios, carteira de coins, extrato, resgate de mesada, cofrinho de metas e push notifications | Concluída |
| **Fase 7** | `M7: Deploy Hostinger, Testes & Preparo CMS` | Portal Beta (`/`), Web App (`/app`), config EAS APK, Cron 15 dias e preparo CMS | Em andamento |

---

## Checklist Detalhado de Issues Sugeridas

### Fase 0 — Fundação & Documentação (`M0`)
- [x] Definir visão do produto, requisitos funcionais, regras de negócio e RNF
- [x] Projetar arquitetura Hostinger (PHP 8+ + MySQL + Storage privado + Cron)
- [x] Criar modelagem completa do banco (`backend/database/schema.sql`) e seed
- [x] Documentar contrato completo da API REST (`/api/v1`)
- [x] Mapear telas e fluxos UX (Responsável, Criança e Modo Compartilhado com PIN)
- [x] Configurar padrão de repositório, `.gitignore`, `CHANGELOG.md` e templates `.github/`

### Fase 1 — Backend Core (`M1`)
- [x] Estruturar projeto PHP 8+ (`public/index.php`, roteador, `.env`, CORS, tratamento padronizado de erros, PDO MySQL)
- [x] Implementar autenticação JWT HS256 + `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- [x] Implementar login infantil via código (`POST /auth/child-login`) com validação de `code_version`
- [x] Implementar PIN do responsável (`POST /auth/pin`, `POST /auth/verify-pin`) e `POST /auth/switch-to-child/{id}`
- [x] Implementar gestão da família (`GET/PATCH /family`) e CRUD de filhos (`GET/POST/PATCH /children`, regenerar código)

### Fase 2 — Backend Tarefas, Fotos & Gamificação (`M2`)
- [x] Implementar CRUD de `task_templates` + atribuição múltipla em `task_assignments`
- [x] Implementar motor de agenda diária/semanal (`GET /children/{id}/schedule`) com fuso horário da família e bloqueio de dias passados/futuros
- [x] Implementar upload de evidência (`POST /tasks/{id}/submit`) com validação MIME/tamanho e storage privado
- [x] Implementar leitura autenticada da foto (`GET /executions/{id}/photo`) retornando `410 Gone` quando já excluída
- [x] Implementar revisão pelo responsável (`POST /executions/{id}/review`): exclusão imediata da foto, crédito de coins+XP, cálculo de nível, desbloqueio de prêmios, streak e registro no extrato
- [x] Implementar CRUD de `level_rewards` e entrega de prêmios (`POST /unlocked-rewards/{id}/deliver`)

### Fase 3 — Backend Financeiro, Push & Cron (`M3`)
- [x] Implementar extrato paginado (`GET /children/{id}/transactions`) e bônus manual
- [x] Implementar fluxo completo de resgate de mesada (`GET/POST /redemptions`, `POST /redemptions/{id}/review` com estorno em caso de recusa)
- [x] Implementar Cofrinho de Metas (`GET/POST /goals`, depósito, retirada e conclusão com travamento transacional)
- [x] Implementar registro de `device_tokens` e serviço de envio via Expo Push API (`cURL`)
- [x] Implementar script CLI `backend/cron/cleanup_photos.php` para apagar fotos com mais de 15 dias e registrar auditoria

### Fase 4 — Mobile Base, Auth & Perfis (`M4`)
- [x] Inicializar projeto Expo (JavaScript, React Navigation, Design System base, cliente HTTP com interceptors JWT)
- [x] Criar telas de Boas-vindas, Cadastro/Login do Responsável e Login da Criança por Código
- [x] Implementar persistência segura (`expo-secure-store` + fallback web) e fluxo de Modo Compartilhado (trocar para criança + modal de PIN para voltar)
- [x] Criar telas de gestão de filhos (listar, cadastrar, exibir código de acesso, regenerar código) e configuração da família/PIN

### Fase 5 — Mobile Tarefas & Fotos (`M5`)
- [x] Criar gestão de tarefas no Modo Responsável (listar, criar/editar tarefa avulsa ou recorrente para 1 ou mais filhos)
- [x] Criar painel da criança com seletor semanal e lista de missões do dia (regras visuais de bloqueio para passado/futuro)
- [x] Criar tela de conclusão de missão com câmera/galeria + compressão automática (`expo-image-manipulator` <= 800px) + comentário opcional
- [x] Criar fila de aprovação no Modo Responsável com visualização da foto, aprovação e reprovação (feedback + permitir reenvio hoje)
- [x] Integrar ilustração padrão embutida no app (`photo-cleared-placeholder.png`) sempre que a foto tiver sido removida após validação ou após 15 dias

### Fase 6 — Mobile Gamificação & Finanças (`M6`)
- [x] Criar cabeçalho gamificado (XP, barra de nível, streak) e tela de trilha de níveis/prêmios (criança e responsável)
- [x] Criar Carteira da Criança (saldo em coins, equivalente em R\$, extrato e solicitação de resgate de mesada)
- [x] Criar gestão de resgates de mesada no Modo Responsável (marcar como pago, recusar e bônus manual)
- [x] Criar tela de Cofrinho de Metas (criar meta, depositar, retirar e concluir)
- [x] Integrar registro seguro de Expo Push Notifications

### Fase 7 — Deploy Hostinger, Testes & Futuro CMS (`M7`)
- [x] Documentar e executar deploy na Hostinger (API PHP, `.htaccess`, `.env`, migrations MySQL e guia do Cron Job em `docs/07-deploy-beta-e-apk.md`)
- [x] Publicar Landing Page Beta (`https://mykids.dfilitto.com.br/`) e App Web 24h (`https://mykids.dfilitto.com.br/app/`)
- [x] Configurar build mobile Expo EAS (`mobile/eas.json` com perfil `preview` gerando `.apk` Android)
- [x] Gerar APK Android via Expo EAS Build e publicar em `https://mykids.dfilitto.com.br/downloads/mykids-beta.apk`
- [ ] Agendar Cron Job de 15 dias no hPanel Hostinger (`cron/cleanup_photos.php`)
- [ ] Especificar Fase 8 (CMS Web Admin) aproveitando a API `/api/v1`
