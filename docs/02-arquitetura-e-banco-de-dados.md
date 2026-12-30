# 02 — Arquitetura Técnica e Banco de Dados MySQL

## 1. Visão Geral da Arquitetura

O **MyKids** adota uma arquitetura cliente-servidor desacoplada, otimizada para rodar com baixo custo e alta confiabilidade na **hospedagem compartilhada da Hostinger (PHP 8+ e MySQL)**, mantendo a base limpa para o futuro **CMS Web**.

```mermaid
flowchart LR
    subgraph Mobile["App Mobile (React Native + Expo)"]
        ParentUI["Modo Responsavel"]
        ChildUI["Modo Crianca (Proprio ou Compartilhado + PIN)"]
        ImgComp["Compressao de Foto (expo-image-manipulator)"]
    end

    subgraph Hostinger["Servidor Hostinger"]
        API["API REST PHP 8+ (/api/v1)"]
        Auth["JWT + Validacao de Familia/Role"]
        Storage["Storage Privado de Fotos (storage/uploads)"]
        Cron["Cron Job Diario (cleanup_photos.php > 15 dias)"]
        DB[("MySQL 8 / MariaDB (InnoDB)")]
    end

    subgraph External["Servicos Externos"]
        ExpoPush["Expo Push Notification Service"]
    end

    subgraph Future["Futuro"]
        CMS["CMS Web Admin"]
    end

    Mobile -->|"HTTPS + JSON / Multipart"| API
    API --> Auth
    API --> DB
    API --> Storage
    API -->|"cURL HTTPS"| ExpoPush
    ExpoPush -->|"Push"| Mobile
    Cron --> DB
    Cron -->|"unlink() fotos > 15d"| Storage
    CMS -.->|"HTTPS + JWT Admin"| API
```

---

## 2. Decisões Arquiteturais

### 2.1. Backend em PHP 8+ (Padrão Hostinger Compartilhada)
- **Estrutura limpa e sem dependência pesada**: arquitetura em camadas (`public/index.php` -> Router -> Middlewares -> Controllers -> Services -> Repositories -> PDO MySQL).
- **Zero dependências externas obrigatórias** (JWT HS256 nativo com `hash_hmac`, envio de Expo Push via `cURL`, validação de upload via `finfo`). Opcionalmente usa Composer apenas para autoload PSR-4 (ou autoloader leve próprio para facilitar deploy via FTP/Git na Hostinger).
- **Configuração por ambiente**: arquivo `.env` fora da pasta pública (`public_html`), mantendo credenciais do MySQL e `JWT_SECRET` protegidos.

### 2.2. Armazenamento Seguro e Exclusão de Fotos
1. **No App Mobile**: antes do upload, `expo-image-manipulator` redimensiona a foto para largura máxima de `800px` e qualidade `0.55` (JPEG), reduzindo fotos de 4 MB para ~80 KB.
2. **No Upload (`POST /api/v1/tasks/{templateId}/submit`)**:
   - Valida MIME real com `finfo` (`image/jpeg`, `image/webp`, `image/png`) e tamanho máximo de `500 KB`.
   - Salva fora do `public_html` (ex.: `backend/storage/uploads/family_{id}/{uuid}.jpg`) com nome aleatório.
3. **Na Leitura (`GET /api/v1/executions/{id}/photo`)**:
   - Exige token válido e verifica se o usuário pertence à mesma `family_id`.
   - Retorna o binário da imagem com header `Cache-Control: private, max-age=300`.
4. **Na Exclusão**:
   - **Imediata**: ao aprovar ou reprovar em `POST /api/v1/executions/{id}/review`, o serviço executa `unlink($fullPath)`, limpa `photo_path = NULL` e define `photo_status = 'deleted_on_review'`.
   - **Por expiração (15 dias)**: o Cron Job `backend/cron/cleanup_photos.php` (configurado no hPanel da Hostinger para rodar diariamente às 03:00) busca registros com `photo_status = 'stored' AND photo_uploaded_at < DATE_SUB(UTC_TIMESTAMP(), INTERVAL 15 DAY)`, apaga os arquivos físicos e atualiza `photo_status = 'deleted_expired'`.
5. **No App Mobile**: quando `photo_status` for `'deleted_on_review'` ou `'deleted_expired'`, o componente exibe um asset estático local (ilustração padrão do app indicando foto removida por privacidade).

### 2.3. Materialização Inteligente das Tarefas do Dia (Lazy Materialization)
Em vez de um Cron Job gerar milhares de linhas futuras no banco para tarefas recorrentes:
- `task_templates` armazena a definição e a regra de recorrência (`once`, `daily`, `weekly_days`).
- `task_assignments` define quais filhos recebem cada tarefa.
- Quando o app consulta a agenda do dia ou da semana (`GET /api/v1/children/{id}/schedule?date=YYYY-MM-DD`), a API calcula quais templates valem para cada data no fuso da família e faz um `LEFT JOIN` com `task_executions` daquela data.
- O registro em `task_executions` é criado no momento em que a criança submete a tarefa (ou sob demanda quando há interação), garantindo banco enxuto e performance excelente no MySQL compartilhado.
- Datas anteriores a "hoje" sem registro em `task_executions` são retornadas pela API com status calculado `missed` (bloqueado para interação). Datas futuras são retornadas com status calculado `upcoming` (somente visualização).

### 2.4. Autenticação Dupla (Celular Próprio + Modo Compartilhado)
- **Responsável**: recebe `access_token` (JWT) com `role: 'guardian'`, `family_id` e `guardian_id`.
- **Criança (Celular Próprio)**: faz login com `access_code` (ex.: `MK-482917`) e recebe `access_token` (JWT) com `role: 'child'`, `family_id`, `child_id` e `code_version`. Se o responsável regenerar o código, `code_version` incrementa e o token anterior da criança é imediatamente invalidado.
- **Modo Compartilhado (Celular do Responsável)**:
  - O token do responsável permanece salvo com segurança (`expo-secure-store`).
  - O responsável ativa "Entrar como [Filho]" -> a API emite um token de escopo infantil (`acting_as_child_id`) ou o app entra em estado travado de UI infantil.
  - Para sair do Modo Criança e voltar ao Painel do Responsável, o app exige validação do **PIN de 4 dígitos** contra `POST /api/v1/auth/verify-pin`.

---

## 3. Modelagem do Banco de Dados (DER)

```mermaid
erDiagram
    families ||--o{ guardians : "possui"
    families ||--o{ children : "possui"
    families ||--o{ task_templates : "define"
    families ||--o{ level_rewards : "configura"

    children ||--o{ task_assignments : "recebe"
    task_templates ||--o{ task_assignments : "atribuida"

    task_templates ||--o{ task_executions : "gera"
    children ||--o{ task_executions : "executa"
    guardians ||--o{ task_executions : "revisa"

    children ||--o{ coin_transactions : "movimenta"
    children ||--o{ redemption_requests : "solicita"
    guardians ||--o{ redemption_requests : "aprova"

    children ||--o{ savings_goals : "cria"
    children ||--o{ child_unlocked_rewards : "desbloqueia"
    level_rewards ||--o{ child_unlocked_rewards : "concede"

    families ||--o{ device_tokens : "registra"
    families ||--o{ audit_logs : "registra"

    families {
        bigint id PK
        varchar name
        varchar timezone
        int coins_per_brl
        int min_redemption_coins
        varchar plan_code
        timestamp created_at
    }

    guardians {
        bigint id PK
        bigint family_id FK
        varchar name
        varchar email UK
        varchar password_hash
        varchar pin_hash
        enum role
        tinyint is_active
    }

    children {
        bigint id PK
        bigint family_id FK
        varchar name
        varchar nickname
        varchar avatar_key
        varchar access_code UK
        int code_version
        int xp_total
        int current_level
        int coins_balance
        int coins_locked_goals
        int current_streak
        int best_streak
        date last_streak_date
        tinyint is_active
    }

    task_templates {
        bigint id PK
        bigint family_id FK
        bigint created_by FK
        varchar title
        text description
        varchar category_icon
        int coins_reward
        int xp_reward
        tinyint requires_photo
        enum recurrence_type
        varchar recurrence_days
        date start_date
        date end_date
        tinyint is_active
    }

    task_assignments {
        bigint id PK
        bigint task_template_id FK
        bigint child_id FK
        tinyint is_active
    }

    task_executions {
        bigint id PK
        bigint family_id FK
        bigint task_template_id FK
        bigint child_id FK
        date scheduled_date
        enum status
        text child_note
        varchar photo_path
        enum photo_status
        timestamp photo_uploaded_at
        timestamp submitted_at
        bigint reviewed_by FK
        timestamp reviewed_at
        text review_note
        tinyint allow_resubmit
        int coins_awarded
        int xp_awarded
    }

    level_rewards {
        bigint id PK
        bigint family_id FK
        bigint child_id FK
        int level_required
        varchar title
        text description
        varchar icon_key
    }

    child_unlocked_rewards {
        bigint id PK
        bigint child_id FK
        bigint level_reward_id FK
        enum status
        timestamp unlocked_at
        timestamp delivered_at
    }

    coin_transactions {
        bigint id PK
        bigint family_id FK
        bigint child_id FK
        enum type
        int amount
        int balance_after
        varchar reference_type
        bigint reference_id
        varchar description
        timestamp created_at
    }

    redemption_requests {
        bigint id PK
        bigint family_id FK
        bigint child_id FK
        int coins_amount
        int money_amount_cents
        enum status
        varchar child_note
        varchar guardian_note
        bigint reviewed_by FK
        timestamp reviewed_at
        timestamp paid_at
    }

    savings_goals {
        bigint id PK
        bigint family_id FK
        bigint child_id FK
        varchar title
        varchar icon_key
        int target_coins
        int saved_coins
        enum status
        timestamp completed_at
    }

    device_tokens {
        bigint id PK
        bigint family_id FK
        enum owner_type
        bigint owner_id
        varchar expo_push_token UK
        varchar platform
        tinyint is_active
    }

    audit_logs {
        bigint id PK
        bigint family_id FK
        enum actor_type
        bigint actor_id
        varchar action
        varchar entity_type
        bigint entity_id
        json metadata
        timestamp created_at
    }
```

---

## 4. Detalhes Importantes das Tabelas

- **Charset & Engine**: Todas as tabelas usam `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci` para suportar emojis nas tarefas, notas e metas das crianças.
- **Moeda em centavos (`money_amount_cents`)**: Valores financeiros em reais são sempre armazenados como inteiros em centavos (`1000` = R\$ 10,00) para eliminar erros de ponto flutuante.
- **Taxa de conversão (`coins_per_brl`)**: Exemplo: `10` significa que 10 coins equivalem a R\$ 1,00 (portanto 100 coins = R\$ 10,00). Cálculo: `money_amount_cents = ROUND((coins_amount * 100) / coins_per_brl)`.
- **Recorrência (`recurrence_days`)**: Para `weekly_days`, guarda os dias separados por vírgula no padrão ISO-8601 (`1` = Segunda ... `7` = Domingo), ex.: `"1,2,3,4,5"` para dias úteis.
- **Chave única de execução**: `UNIQUE KEY uq_execution_day (task_template_id, child_id, scheduled_date)` impede duplicação da mesma tarefa no mesmo dia para o mesmo filho.
- **Script pronto para importação**: o schema completo está em [backend/database/schema.sql](../backend/database/schema.sql).

---

## 5. Preparação para o Futuro CMS

O banco e a API já contemplam os requisitos do futuro CMS administrativo:
- `families.plan_code` e `families.is_active` para futura gestão de planos/assinaturas.
- `guardians.role` com suporte a `'parent'` e `'super_admin'`.
- `audit_logs` para rastreabilidade de ações críticas.
- Versionamento de rotas em `/api/v1` permitindo evoluir endpoints sem quebrar versões antigas do app mobile.
