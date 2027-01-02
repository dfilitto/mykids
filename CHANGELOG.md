# Changelog

Todas as mudanças notáveis do projeto **MyKids** serão documentadas neste arquivo.

O formato segue a convenção [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e versionamento semântico.

## [Unreleased]

### Added
- **Identidade Visual Comercial Completa, Personalização de Mascote do Porquinho, Temas & Papéis de Parede**:
  - Migration `backend/database/migrations/005_personalization.sql` adicionando `children.theme_key`, `children.piggy_key`, `children.wallpaper_key` e `guardians.wallpaper_key` no MySQL e nos endpoints de perfil/sessão (`AuthController`, `ProfileAvatarController`).
  - **6 Mascotes ilustrados do Porquinho** em estilo anime cel-shaded (`Clássico`, `Real`, `Astronauta`, `Ninja`, `Unicórnio`, `Super-Herói`) em `mobile/assets/piggies/` exibidos no Cofrinho e trocáveis pela criança em 1 toque.
  - **5 Papéis de Parede suaves** (`Limpo`, `Galáxia Pastel`, `Nuvens Mágicas`, `Menta`, `Pôr do Sol`) aplicados com película de legibilidade (`AppBackground`) para crianças e responsáveis, mais **5 Cores de Tema** personalizáveis no Modo Criança (`Roxo Mágico`, `Azul Espacial`, `Rosa Estrela`, `Verde Aventura`, `Laranja Solar`).
  - **Ícone oficial do App** (`icon.png`, `android-icon-foreground.png`, `favicon.png`), fonte **Nunito** (`@expo-google-fonts/nunito`), **Confete animado** (`CelebrationModal`) ao concluir missões ou bater metas no Porquinho, ícones vetoriais pastel (`TaskIconBadge`), moldura responsiva centralizada na Web e unificação visual com cabeçalhos em gradiente em todas as telas do Responsável e de Login.
- **Biblioteca de Prêmios Pré-definidos ("✨ Modelos Prontos") no MySQL**:
  - Migration `backend/database/migrations/004_reward_presets.sql` criando a tabela `reward_presets` (pronta para o futuro CMS) com 16 prêmios curados do Nível 2 ao 10 divididos em 4 categorias (**Lazer**, **Passeios**, **Privilégios**, **Especiais**) e faixa etária sugerida, além da coluna `level_rewards.preset_id`.
  - Novos endpoints `GET /api/v1/reward-presets` e `POST /api/v1/rewards/from-presets` (com suporte a prêmio para **Toda a família** ou **filho específico**).
  - Modal **✨ Modelos de Prêmios** em `GuardianFamilyScreen` (aba Prêmios) com seletor de destinatário, filtros por categoria e faixa etária, ativação múltipla, selo **`Já ativo ✓`**, **`Personalizar ✏️`** e novos ícones de prêmios (`🍕`, `📚`, `👑`, `⛺`).
- **Biblioteca de Tarefas Pré-definidas ("✨ Modelos Prontos") no MySQL + Edição/Remoção de Prêmios**:
  - Migration `backend/database/migrations/003_task_presets.sql` criando a tabela `task_presets` (pronta para gestão via CMS futuro) com 16 modelos curados divididos em 4 categorias (**Quarto**, **Casa**, **Estudos**, **Hábitos**) e tags de faixa etária sugerida (`4-7 anos`, `6-10 anos`, `8-13 anos`, `Todas as idades`), além da coluna `task_templates.preset_id`.
  - Novos endpoints `GET /api/v1/task-presets` e `POST /api/v1/tasks/from-presets` para consulta da biblioteca (marcando modelos já ativos na família) e ativação em lote para 1 ou mais filhos.
  - Modal **✨ Modelos Prontos** na aba Tarefas do responsável com seletor visual de filhos, filtros por categoria e faixa etária, seleção múltipla com barra de ativação rápida, badge **`Já ativa ✓`** e botão **`Personalizar ✏️`** para ajustar coins/XP/dias antes de salvar.
  - Botões de **Editar** e **Remover** prêmio na aba Família → Prêmios (`GuardianFamilyScreen`).
- **Pacote de 17 Avatares Ilustrados estilo Crunchyroll / Netflix (100% padronizados e sem rótulos)**:
  - Substituídos todos os avatares por 17 retratos ilustrados em estilo anime cel-shaded (`320×320`, 19–29 KB cada) em `mobile/assets/avatars/`: 9 de **Fantasia & Heróis** e 8 de **Família & Pessoas** (masculinos e femininos: pais, crianças, adolescentes e avós).
  - Seletor `AvatarSelector` em grade 3 colunas limpa **sem rótulos de texto** (estilo Netflix/Crunchyroll), mantendo câmera/galeria para foto real.
- **Redesign Visual Comercial + Cofrinho estilo Porquinho do Inter + Foto/Avatar editável pela Criança**:
  - Novos endpoints `PATCH /api/v1/children/{id}/profile` e permissão própria em `POST /api/v1/children/{id}/avatar-photo` permitindo à criança/adolescente trocar seu avatar (Fantasia/Pessoas) ou foto de perfil tocando no próprio avatar.
  - Instalado `expo-linear-gradient` e aplicado redesign comercial em todo o app: barra de abas lúdica com cápsulas coloridas por tema e ícone vetorial de cofrinho (`FontAwesome5`), cabeçalhos em gradiente, progresso diário de missões, calendário semanal com indicadores coloridos, **Cofrinho estilo Porquinho do Inter** (saldo em R\$ + Coins, ações circulares `Guardar`/`Resgatar`/`Novo Objetivo` e depósito rápido em 1 toque `+10 / +25 / +50`), Carteira estilo cartão digital jovem, Prêmios em trilha vertical conectada e Home do Responsável com cards KPI elevados.
- **Portal Beta (`/`), App Web 24h (`/app`) e Configuração EAS APK**:
  - Landing page oficial de Beta Teste em `backend/index.html` com status ao vivo da API, guia rápido de uso, links do projeto e detecção automática do arquivo `downloads/mykids-beta.apk`.
  - Exportação do aplicativo React Native + Expo para Web hospedado em `https://mykids.dfilitto.com.br/app/` (`mobile/app.config.js` + script `npm run build:web-hostinger`).
  - Configuração `mobile/eas.json` (perfil `preview` gerando `.apk` Android) e `android.package` / `ios.bundleIdentifier` em `mobile/app.json`.
  - Primeiro APK Android Beta (`v1.0.0-beta.1`, 77 MB) gerado no Expo EAS Build e publicado em `https://mykids.dfilitto.com.br/downloads/mykids-beta.apk`.
  - Guia completo de deploy, publicação de APK e Cron Job em `docs/07-deploy-beta-e-apk.md`.
- **Avatares Grandes (Fantasia/Heróis e Pessoas) + Foto de Perfil para Pais e Crianças**:
  - Migration `backend/database/migrations/002_profile_avatars.sql` adicionando `avatar_key` e `avatar_photo_path` em `guardians` e `avatar_photo_path` em `children`.
  - Novos endpoints `PATCH /api/v1/auth/profile`, `POST /api/v1/auth/avatar-photo`, `GET /api/v1/guardians/{id}/avatar`, `POST /api/v1/children/{id}/avatar-photo` e `GET /api/v1/children/{id}/avatar`.
  - Novo componente `AvatarSelector` com 20 avatares grandes categorizados (**Fantasia & Heróis**: Guerreiro, Heroína, Fada, Mago, Feiticeira, Elfo, Elfa, Princesa, Príncipe, Sereia, Ninja, Astronauta; **Pessoas**: Mãe, Pai, Mulher, Homem, Menina, Menino, Vovó, Vovô) + upload de foto via câmera/galeria com recorte 1:1.
  - Edição de perfil/foto para o responsável (cadastro e aba Família → Perfil/PIN) e para crianças (cadastro e edição na aba Família → Filhos).
### Fixed
- Corrigido fluxo de adição de tarefas e margem superior no Android migrando todas as telas para `SafeAreaView` (`react-native-safe-area-context`), adicionando alertas multiplataforma (`feedback.js`), banner de orientação quando não há filhos cadastrados e erros inline no formulário de tarefas.
- **Fases 4, 5 e 6 — Aplicativo Mobile em React Native + Expo (JavaScript)**:
  - Projeto Expo completo em `mobile/` conectado à API `https://mykids.dfilitto.com.br/api/v1`.
  - Autenticação para Responsável, Código Infantil (`MK-XXXXXX`) e Modo Compartilhado protegido por PIN de 4 dígitos.
  - Modo Responsável: painel da família, fila de aprovação de tarefas com foto e feedback, cadastro de tarefas avulsas/recorrentes para 1 ou vários filhos, gestão de filhos, regras da mesada, resgates, bônus e prêmios por nível.
  - Modo Criança: missões de hoje e agenda semanal (com bloqueio de dias passados e futuros), envio de foto comprimida em baixa resolução + placeholder embutido pós-exclusão, carteira com extrato e pedido de mesada, cofrinho de metas e trilha de níveis/prêmios.
- **Fases 2 e 3 — Backend API v1.0.0 Completo (Hostinger)**:
  - Serviços `PhotoStorageService`, `ScheduleService` e `PushService` (Expo Push API).
  - Endpoints de Tarefas e Agenda (`/api/v1/tasks`, `/api/v1/children/{id}/schedule`, `/api/v1/tasks/{id}/submit`).
  - Endpoints de Execuções, Fotos e Validação (`/api/v1/executions/pending-review`, `/api/v1/executions/{id}/photo` com `410 Gone` quando removida, `/api/v1/executions/{id}/review` com exclusão imediata da foto, XP, nível, streak e desbloqueio de prêmios).
  - Endpoints de Prêmios por Nível (`/api/v1/rewards`, `/api/v1/unlocked-rewards/{id}/deliver`).
  - Endpoints de Educação Financeira (extrato, bônus manual, resgate de mesada com estorno e cofrinho de metas).
  - Endpoints de Dispositivos Push (`/api/v1/devices/*`) e Cron Job CLI `backend/cron/cleanup_photos.php` (> 15 dias).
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
