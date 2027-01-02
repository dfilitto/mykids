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

---

## 2026-12-30 — Fases 4, 5 e 6: Aplicativo Mobile React Native + Expo (JavaScript)

### Entregas Realizadas
- Criado aplicativo mobile em `mobile/` com **React Native + Expo (JavaScript, sem TypeScript)** e React Navigation (`NativeStack` + `BottomTabs`), já apontando para `https://mykids.dfilitto.com.br/api/v1`.
- Implementados `AuthContext` e `sessionStorage` (`expo-secure-store` no celular + fallback Web), cliente API REST completo (`mobile/src/services/api.js`), compressor de fotos em baixa resolução (`expo-image-manipulator` máx. 800px, JPEG 55%) e registro seguro de Expo Push.
- Implementado componente `ProtectedTaskPhoto` com asset embutido (`mobile/assets/photo-cleared-placeholder.png`) que exibe a foto autenticada enquanto está em análise e exibe automaticamente a imagem padrão após validação ou expiração de 15 dias.
- Criadas telas de autenticação (`WelcomeScreen`, `GuardianAuthScreen`, `ChildCodeLoginScreen`) e `PinModal` para troca segura entre Modo Responsável e Modo Criança no mesmo aparelho.
- Criadas todas as 4 abas do **Modo Responsável**: Início da Família (com acompanhamento semanal dos filhos), Fila de Aprovação com foto/feedback/reenvio, Gestão de Tarefas (avulsas/recorrentes para 1 ou mais filhos) e Família/Mesada/Prêmios/PIN.
- Criadas todas as 4 abas do **Modo Criança**: Missões (agenda semanal + bloqueio estrito de dias passados e futuros + envio com foto em baixa resolução), Carteira (coins, equivalente em R\$, extrato e pedido de mesada), Cofrinho de Metas e Trilha de Níveis/Prêmios.
- Validado o bundle completo do Expo Metro (708 módulos compilados sem erros).

### Próximo Passo
- Testar o aplicativo ponta a ponta via **Expo Go** no celular / **Expo Web** conectado ao servidor real na Hostinger e finalizar a **Fase 7** (configuração do Cron de 15 dias no hPanel, polimento e planejamento do CMS Web).

---

## 2026-12-31 — Melhorias de UX: Tarefas, Avatares Grandes (Fantasia/Pessoas) e Foto de Perfil

### Entregas Realizadas
- Aplicada migration `002_profile_avatars.sql` na Hostinger (`guardians.avatar_key`, `guardians.avatar_photo_path` e `children.avatar_photo_path`) e publicado `ProfileAvatarController` via FTP.
- Criado componente `AvatarSelector` com 20 avatares grandes ilustrados (**Fantasia & Heróis** e **Pessoas**) + opção de tirar/escolher **foto real** (comprimida 1:1) tanto para o responsável quanto para as crianças.
- Adicionada edição completa de perfil para pais (`Família → Perfil/PIN`) e para crianças (`Família → Filhos → Editar / Foto`).
- Corrigido fluxo de criação de tarefas (`GuardianTasksScreen`) com botão proeminente, banner orientando cadastro de filho quando a lista está vazia, erros inline, alertas multiplataforma (`mobile/src/services/feedback.js`) e migração global para `SafeAreaView` do `react-native-safe-area-context`.

---

## 2026-12-31 — Correção de Upload Android + Portal Beta, App Web 24h e Config EAS APK

### Entregas Realizadas
- Corrigida barra inferior no Android com `useSafeAreaInsets()` e adicionado atalho direto **`📋 Cadastrar / Ver Tarefas`** na tela inicial do responsável.
- Corrigido envio de fotos no React Native Android migrando uploads de tarefas e fotos de perfil para JSON `photo_base64` comprimido (evitando bug de `FormData` + `fetch()` no Android), mantendo compatibilidade com `multipart/form-data` no PHP.
- Criada Landing Page Beta em `backend/index.html` (`https://mykids.dfilitto.com.br/`) com selo Beta Teste, status ao vivo da API, explicação de privacidade das fotos, guia rápido em 4 passos, link do GitHub e detecção automática de `downloads/mykids-beta.apk`.
- Publicada versão Web 24h do app Expo em `https://mykids.dfilitto.com.br/app/` (`mobile/app.config.js` + `npm run build:web-hostinger`) e regras SPA/APK no `backend/.htaccess`.
- Configurado `mobile/eas.json` (`preview` gerando `.apk` Android) e criado guia completo `docs/07-deploy-beta-e-apk.md`.

---

## 2027-01-01 — APK Android Beta Gerado no Expo EAS e Publicado na Hostinger

### Entregas Realizadas
- Projeto vinculado à conta Expo `@danilo.filitto/mykids` (`projectId: 0b0315ae-187f-4bfa-8446-fd4b558169f6`) com Keystore Android gerada na nuvem.
- Build Android `preview` (`c55c6b04-ef7d-4899-aefe-3366922ba573`) finalizado com sucesso (77 MB) e publicado em `https://mykids.dfilitto.com.br/downloads/mykids-beta.apk`.
- Atualizado `backend/downloads/release.json` ativando automaticamente o botão **"Baixar APK Android"** na Landing Page Beta (`https://mykids.dfilitto.com.br/`).

---

## 2027-01-01 — Redesign Visual Comercial, Cofrinho Estilo Inter e Avatar/Foto Editável pela Criança

### Entregas Realizadas
- Liberado no backend (`ProfileAvatarController` + `public/index.php`) para que a própria criança/adolescente altere seu apelido, avatar grande ou foto de perfil diretamente no Modo Criança.
- Instalado `expo-linear-gradient` e redesenhadas as telas principais com acabamento de app comercial:
  - **Barra de Abas Lúdica**: cantos arredondados elevados, cápsulas ativas coloridas por tema (Missões roxo, Carteira dourado, Cofrinho laranja-Inter com ícone `piggy-bank`, Prêmios azul-céu).
  - **Cofrinho estilo Porquinho do Inter**: hero em gradiente laranja/coral com saldo em R\$ + Coins, botões circulares (`Guardar`, `Resgatar`, `Novo Objetivo`), dicas de educação financeira e depósito rápido em 1 toque (`+10`, `+25`, `+50` coins).
  - **Missões**: hero em gradiente com avatar clicável (`📷`) para personalizar perfil, card de progresso do dia, calendário semanal com bolinhas de status e cards de missão com barra lateral colorida.
  - **Carteira, Prêmios, Boas-Vindas e Home do Responsável**: cartão digital MyKids Pay, trilha vertical conectada de níveis/prêmios e cabeçalhos em gradiente com cards KPI elevados.
- Atualizada a versão Web 24h em `https://mykids.dfilitto.com.br/app/` e API na Hostinger.

---

## 2027-01-01 — Avatares Ilustrados estilo Crunchyroll / Netflix

### Entregas Realizadas
- Criado pacote com 15 avatares ilustrados em alta qualidade (`320×320`, leves ~20–36 KB) em `mobile/assets/avatars/` divididos em **Fantasia & Heróis** (Guerreiro, Heroína, Fada, Mago, Ninja, Princesa, Princesa Real, Elfo, Astronauta) e **Família & Pessoas** (Mãe, Pai, Menina, Menino, Vovó, Vovô).
- Atualizados `AvatarCircle` (`Ui.js`) e `AvatarSelector` para exibir retratos ilustrados em tela cheia no cartão com grade 3 colunas no estilo perfil da Netflix/Crunchyroll.
- Publicada atualização em `https://mykids.dfilitto.com.br/app/` e sincronizado no GitHub.
- Removidos rótulos de texto da grade de avatares e completada a coleção 100% padronizada com **17 retratos anime cel-shaded** (9 de Fantasia/Heróis + 8 de Família/Pessoas masculinos e femininos, todos verificados visualmente).

---

## 2027-01-02 — Biblioteca de Tarefas Pré-definidas (Modelos Prontos) e Gestão de Prêmios

### Entregas Realizadas
- Adicionadas ações de **Editar** e **Remover** prêmios na aba Família → Prêmios do responsável.
- Criada migration `backend/database/migrations/003_task_presets.sql` e aplicada no MySQL da Hostinger (`u898044484_mykids`), adicionando a tabela `task_presets` (16 tarefas pré-definidas prontas para manutenção via futuro CMS) e a referência `task_templates.preset_id`.
- Implementados endpoints `GET /api/v1/task-presets` e `POST /api/v1/tasks/from-presets` em `TaskController.php` e `public/index.php`.
- Criado modal **✨ Modelos Prontos** em `GuardianTasksScreen.js` com filtros por categoria (`Quarto`, `Casa`, `Estudos`, `Hábitos`) e faixa etária (`4-7 anos`, `6-10 anos`, `8-13 anos`, `Todas as idades`), seleção em lote para múltiplos filhos, selo **`Já ativa ✓`** e botão **`Personalizar ✏️`**.
- Atualizados Web App (`/app/`) na Hostinger, contrato de API (`docs/03-contrato-api.md`) e repositório GitHub (`develop`).
- Expandida a mesma arquitetura de modelos prontos para **Prêmios por Nível**: criada e aplicada migration `004_reward_presets.sql` (`reward_presets` com 16 prêmios progressivos do Nível 2 ao 10 + `level_rewards.preset_id`), endpoints `GET /api/v1/reward-presets` e `POST /api/v1/rewards/from-presets`, e modal **✨ Modelos de Prêmios** em `GuardianFamilyScreen.js` com filtro por categoria/idade, escolha de *Toda a família* ou filho específico, ativação em lote e personalização.

---

## 2027-01-02 — Acabamento Visual Comercial: Logo Oficial, Fonte Nunito, Mascotes do Porquinho, Papéis de Parede & Confete

### Entregas Realizadas
- Gerado o **ícone oficial do app MyKids** (`icon.png`, `android-icon-foreground.png`, `android-icon-background.png`, `favicon.png`), **6 mascotes ilustrados do Porquinho** (`Clássico`, `Real`, `Astronauta`, `Ninja`, `Unicórnio`, `Super-Herói`) e **papéis de parede pastel** (`Galáxia`, `Nuvens`, `Menta`, `Pôr do Sol`).
- Criada e aplicada na Hostinger a migration `005_personalization.sql` (`children.theme_key`, `children.piggy_key`, `children.wallpaper_key`, `guardians.wallpaper_key`), persistindo a personalização visual no MySQL em qualquer aparelho.
- Instalados `@expo-google-fonts/nunito`, `expo-font` e `react-native-svg`, configurada a moldura responsiva centralizada no Web (`App.js`) e criados os componentes `AppBackground`, `AppearanceModal`, `CelebrationModal` (confete animado), `TaskIconBadge` e `PiggyAvatar`.
- Unificadas visualmente todas as telas de Login, Boas-vindas e do Responsável (`Início`, `Aprovar`, `Tarefas`, `Família`) com cabeçalhos em gradiente, campos com ícones e mostrar/ocultar senha.
