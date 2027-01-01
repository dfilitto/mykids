# MyKids — App Gamificado de Rotina e Educação Financeira Infantil

Aplicativo mobile em **React Native (Expo)** com backend **API REST em PHP 8+ e MySQL (Hostinger)** para ajudar famílias a organizar as atividades diárias das crianças, incentivar autonomia com gamificação (XP, níveis e prêmios) e ensinar educação financeira prática (coins, mesada, extrato e cofrinho de metas).

---

## Principais Funcionalidades

- **Modo Responsável (Pai/Mãe)**
  - Cadastro de conta, gerenciamento da família e definição de PIN para uso em dispositivo compartilhado.
  - Cadastro de um ou mais filhos com geração de **código de acesso individual** para cada criança.
  - Criação de tarefas **avulsas** ou **recorrentes** (diárias ou por dias da semana), atribuídas a um ou múltiplos filhos.
  - Painel de acompanhamento diário e semanal com fila de **validação de tarefas** (visualizar foto enviada, aprovar ou reprovar com feedback e opção de reenvio no mesmo dia).
  - Configuração de **níveis e prêmios** desbloqueáveis e taxa de conversão de **coins para mesada (R\$)**.
  - Gestão de **solicitações de resgate de mesada** e acompanhamento do extrato financeiro dos filhos.

- **Modo Criança**
  - Acesso via **código fornecido pelo responsável** (em celular próprio) ou via **troca rápida de perfil** no celular do responsável (com retorno protegido por PIN).
  - Visualização de nível atual, barra de XP, saldo de coins, sequência de dias (streak), agenda da semana e tarefas de hoje.
  - **Regra estrita do dia atual**: interação permitida somente nas tarefas do dia vigente (tarefas passadas ficam encerradas; tarefas futuras ficam apenas para visualização).
  - Envio de tarefa concluída com **foto em baixa resolução** (comprimida no app) + comentário opcional.
  - Acompanhamento de aprovação, histórico de coins (extrato), **cofrinho de metas** e solicitação de resgate de mesada.

- **Privacidade e Otimização de Armazenamento**
  - Fotos enviadas são comprimidas antes do upload para consumir pouco espaço na Hostinger.
  - As imagens são **excluídas automaticamente do servidor** logo após a validação do responsável **ou** após **15 dias** via rotina agendada (Cron Job), exibindo uma ilustração padrão embutida no app.

---

## Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| **App Mobile** | React Native + Expo (JavaScript, React Navigation) |
| **Backend API** | PHP 8+ (API REST modular, PDO + JWT, pronta para hospedagem compartilhada Hostinger) |
| **Banco de Dados** | MySQL 8 / MariaDB (Hostinger) |
| **Notificações** | Expo Push Notifications |
| **Rotina de Limpeza** | Cron Job PHP na Hostinger (exclusão automática de fotos > 15 dias) |
| **Futuro CMS** | Preparado via API versionada (`/api/v1`) e suporte a perfis administrativos |

---

## Estrutura do Monorepo

```text
MyKids/
├── docs/                        # Documentação completa de produto, arquitetura, API, UX e etapas
│   ├── 01-visao-e-requisitos.md
│   ├── 02-arquitetura-e-banco-de-dados.md
│   ├── 03-contrato-api.md
│   ├── 04-telas-e-fluxos-ux.md
│   ├── 05-roadmap-e-etapas.md
│   ├── 06-guia-github-e-fluxo.md
│   └── diario-de-etapas.md
├── backend/                     # API REST PHP 8+ e scripts SQL / Cron (Hostinger)
│   └── database/
│       ├── schema.sql
│       └── seed_example.sql
├── mobile/                      # Aplicativo React Native + Expo (criado na Etapa 2)
├── .github/                     # Templates de Issues e Pull Requests
├── CHANGELOG.md                 # Histórico de versões e entregas
└── README.md
```

---

## Links Públicos (Ambiente Beta)

- **Página Inicial (Beta Teste & Download APK)**: https://mykids.dfilitto.com.br/
- **Download Direto APK Android (Beta v1.0.0-beta.1)**: https://mykids.dfilitto.com.br/downloads/mykids-beta.apk
- **Versão Web do App (Celular / PC 24h)**: https://mykids.dfilitto.com.br/app/
- **Status da API REST**: https://mykids.dfilitto.com.br/api/v1/health

---

## Documentação do Projeto

1. [01 — Visão do Produto, Requisitos e Regras de Negócio](docs/01-visao-e-requisitos.md)
2. [02 — Arquitetura Técnica e Banco de Dados MySQL](docs/02-arquitetura-e-banco-de-dados.md)
3. [03 — Contrato da API REST (`/api/v1`)](docs/03-contrato-api.md)
4. [04 — Mapa de Telas, Fluxos e Diretrizes de UX](docs/04-telas-e-fluxos-ux.md)
5. [05 — Roadmap, Fases e Checklist de Etapas](docs/05-roadmap-e-etapas.md)
6. [06 — Guia de GitHub, Branches e Commits](docs/06-guia-github-e-fluxo.md)
7. [07 — Deploy Beta na Hostinger, Web App e APK Android](docs/07-deploy-beta-e-apk.md)
8. [Diário de Etapas](docs/diario-de-etapas.md)
9. [Schema SQL MySQL](backend/database/schema.sql)

---

## Como Rodar o App Mobile

```bash
cd mobile
npm install
npx expo start
```

- Escaneie o QR Code com o aplicativo **Expo Go** (Android/iOS) ou pressione `w` para abrir no navegador (**Expo Web**).
- Por padrão o app já conecta na API em produção (`https://mykids.dfilitto.com.br/api/v1`).

---

## Status Atual

- **Fase 0 — Fundação, Documentação e Modelagem**: Concluída
- **Fases 1, 2 e 3 — Backend API REST v1.0.0 (PHP 8+ / MySQL Hostinger)**: Concluídas e online em `https://mykids.dfilitto.com.br/api/v1`
- **Fases 4, 5 e 6 — App Mobile React Native + Expo (JavaScript)**: Concluídas (com avatares grandes, foto de perfil e envio de fotos estável em base64)
- **Fase 7 — Portal Beta (`/`), Web App 24h (`/app`), EAS APK Config e Documentação**: Em conclusão (pronto para gerar o `.apk` via `npm run build:apk` e ativar Cron 15 dias no hPanel)
