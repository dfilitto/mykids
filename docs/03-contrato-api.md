# 03 — Contrato da API REST (`/api/v1`)

Base URL em desenvolvimento: `http://localhost:8000/api/v1`  
Base URL em produção (Hostinger): `https://mykids.dfilitto.com.br/api/v1`

## Convenções Gerais

- **Formato**: JSON (`Content-Type: application/json`), exceto envio de tarefa com foto (`multipart/form-data`) e download de foto (`image/jpeg` / `image/webp`).
- **Autenticação**: Header `Authorization: Bearer <JWT>`.
- **Envelope de resposta padrão**:

```json
{
  "success": true,
  "data": {},
  "message": "Operacao realizada com sucesso"
}
```

Em caso de erro (`400`, `401`, `403`, `404`, `409`, `422`, `500`):

```json
{
  "success": false,
  "error": {
    "code": "TASK_NOT_TODAY",
    "message": "Voce so pode enviar tarefas do dia de hoje.",
    "details": {}
  }
}
```

---

## 1. Autenticação e Sessão (`/auth`)

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| `POST` | `/auth/register` | Público | Cria família + conta do responsável. Retorna JWT. |
| `POST` | `/auth/login` | Público | Login do responsável (e-mail + senha). Retorna JWT. |
| `POST` | `/auth/child-login` | Público | Login da criança por `access_code` (celular próprio). Retorna JWT infantil. |
| `POST` | `/auth/pin` | Responsável | Define ou altera PIN de 4 dígitos para modo compartilhado. |
| `POST` | `/auth/verify-pin` | Responsável | Valida o PIN para sair do Modo Criança no dispositivo compartilhado. |
| `POST` | `/auth/switch-to-child/{childId}` | Responsável | Gera token temporário de escopo infantil para uso no aparelho do responsável. |
| `GET` | `/auth/me` | Autenticado | Retorna perfil atual, dados da família e fuso horário/data oficial do servidor. |
| `PATCH` | `/auth/profile` | Responsável | Atualiza nome, `avatar_key` e `wallpaper_key` (papel de parede do painel) do responsável. |
| `POST` | `/auth/avatar-photo` | Responsável | Envia foto de perfil do responsável (`photo_base64` ou `multipart/form-data`). |
| `GET` | `/guardians/{guardianId}/avatar` | Autenticado | Retorna a foto de perfil do responsável (`image/jpeg`). |

---

## 2. Família e Configurações (`/family`)

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/family` | Responsável | Retorna configurações da família (`timezone`, `coins_per_brl`, `min_redemption_coins`). |
| `PATCH` | `/family` | Responsável | Atualiza nome da família, fuso horário, taxa de conversão de coins e mínimo de resgate. |

---

## 3. Gestão de Filhos (`/children`)

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/children` | Responsável | Lista todos os filhos com resumo de nível, XP, coins, streak e tarefas pendentes. |
| `POST` | `/children` | Responsável | Cadastra novo filho e gera `access_code` único automaticamente. |
| `PATCH` | `/children/{childId}` | Responsável | Edita nome, apelido, data de nascimento, avatar ou ativa/desativa perfil. |
| `POST` | `/children/{childId}/regenerate-code` | Responsável | Gera novo `access_code` e incrementa `code_version` (invalida sessões antigas). |
| `GET` | `/children/{childId}/dashboard` | Responsável / Própria Criança | Retorna progresso de nível/XP, saldo de coins, coins no cofrinho, streak, resumo da semana e prêmios. |
| `PATCH` | `/children/{childId}/profile` | Responsável / Própria Criança | Permite atualizar apelido, `avatar_key`, `theme_key` (cor do painel), `piggy_key` (mascote do porquinho) e `wallpaper_key` (papel de parede). |
| `POST` | `/children/{childId}/avatar-photo` | Responsável / Própria Criança | Envia foto de perfil da criança (`photo_base64` ou `multipart/form-data`). |
| `GET` | `/children/{childId}/avatar` | Responsável / Própria Criança | Retorna a foto de perfil da criança (`image/jpeg`). |

---

## 4. Tarefas e Agenda (`/tasks` e `/executions`)

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/task-presets` | Responsável | Lista a biblioteca de tarefas pré-definidas armazenadas no MySQL (`task_presets`), com filtros por categoria/faixa etária e IDs já ativos na família. |
| `POST` | `/tasks/from-presets` | Responsável | Ativa em lote 1 ou mais `preset_ids` para os `child_ids` escolhidos, criando registros em `task_templates` vinculados ao `preset_id`. |
| `GET` | `/tasks` | Responsável | Lista todos os templates de tarefas da família com seus filhos atribuídos. |
| `POST` | `/tasks` | Responsável | Cria tarefa avulsa ou recorrente (opcionalmente vinculada a um `preset_id`) e atribui a 1 ou mais `child_ids`. |
| `PATCH` | `/tasks/{taskId}` | Responsável | Atualiza título, descrição, recompensa, recorrência, status ativo ou lista de `child_ids`. |
| `DELETE` | `/tasks/{taskId}` | Responsável | Arquiva/desativa logicamente a tarefa (`is_active = 0`), preservando histórico. |
| `GET` | `/children/{childId}/schedule` | Responsável / Própria Criança | Query `?week_start=YYYY-MM-DD` ou `?date=YYYY-MM-DD`. Retorna agenda com status calculado (`today_pending`, `in_review`, `approved`, `rejected`, `missed`, `upcoming`) e flag `can_interact` (somente `true` para hoje). |
| `POST` | `/tasks/{taskId}/submit` | Própria Criança | Aceita JSON com `photo_base64` (preferencial no app mobile) ou `multipart/form-data` com `photo` (JPEG/WebP <= 500 KB) + `child_note` opcional. Valida no servidor se a tarefa pertence a **hoje**. Muda para `in_review` e envia push ao responsável. |
| `GET` | `/executions/pending-review` | Responsável | Fila de todas as tarefas em análise (`in_review`) da família. |
| `GET` | `/executions/{executionId}/photo` | Responsável / Própria Criança | Retorna a imagem se `photo_status = 'stored'`. Se já excluída, retorna `410 Gone` com `{ photo_status: "deleted_on_review" | "deleted_expired" }` para o app exibir a imagem padrão. |
| `POST` | `/executions/{executionId}/review` | Responsável | Body: `{ decision: "approved" | "rejected", review_note?, allow_resubmit? }`. Deleta a foto imediatamente do disco, credita coins+XP (se aprovada), verifica subida de nível/prêmios e envia push à criança. |

### Exemplo de Payload — `POST /tasks`

```json
{
  "title": "Lavar a louca do almoco",
  "description": "Lavar pratos, copos e talheres e deixar a pia seca.",
  "category_icon": "task_dishes",
  "coins_reward": 20,
  "xp_reward": 30,
  "requires_photo": true,
  "recurrence_type": "weekly_days",
  "recurrence_days": [1, 2, 3, 4, 5],
  "start_date": "2026-12-30",
  "end_date": null,
  "child_ids": [1, 2]
}
```

### Exemplo de Payload — `POST /executions/{executionId}/review`

```json
{
  "decision": "approved",
  "review_note": "Ficou muito bem feito, parabens!"
}
```

Ou em caso de reprovação com direito a refazer hoje:

```json
{
  "decision": "rejected",
  "review_note": "Faltou secar os talheres. Pode fazer de novo hoje!",
  "allow_resubmit": true
}
```

---

## 5. Níveis e Prêmios (`/rewards`)

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/reward-presets` | Responsável | Lista a biblioteca de prêmios pré-definidos armazenadas no MySQL (`reward_presets`), com categorias, faixas etárias, nível sugerido e IDs já ativos na família. |
| `POST` | `/rewards/from-presets` | Responsável | Ativa em lote 1 ou mais `preset_ids` para toda a família (`child_id: null`) ou para um filho específico. |
| `GET` | `/rewards` | Responsável / Criança | Lista prêmios por nível configurados e status de desbloqueio. |
| `POST` | `/rewards` | Responsável | Cadastra novo prêmio para um nível específico (família toda ou filho específico). |
| `PATCH` | `/rewards/{rewardId}` | Responsável | Edita ou desativa prêmio. |
| `POST` | `/unlocked-rewards/{unlockedId}/deliver` | Responsável | Marca prêmio desbloqueado como entregue à criança. |

---

## 6. Educação Financeira — Extrato, Resgate e Cofrinho (`/finance`)

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/children/{childId}/transactions` | Responsável / Própria Criança | Extrato paginado de movimentações de coins (`?page=1&limit=20`). |
| `POST` | `/children/{childId}/bonus` | Responsável | Concede bônus manual em coins (com motivo registrado no extrato). |
| `GET` | `/redemptions` | Responsável / Criança | Lista solicitações de resgate de mesada (filtro por status/filho). |
| `POST` | `/redemptions` | Própria Criança | Solicita troca de `coins_amount` por dinheiro (`money_amount_cents` calculado pela taxa da família). |
| `POST` | `/redemptions/{id}/review` | Responsável | Body: `{ decision: "approved" | "paid" | "rejected", guardian_note? }`. Se rejeitada, devolve coins ao saldo com transação `redeem_refund`. |
| `GET` | `/children/{childId}/goals` | Responsável / Própria Criança | Lista metas do cofrinho. |
| `POST` | `/children/{childId}/goals` | Própria Criança / Responsável | Cria nova meta de poupança (`title`, `icon_key`, `target_coins`). |
| `POST` | `/goals/{goalId}/deposit` | Própria Criança | Transfere coins do saldo disponível para o cofrinho. |
| `POST` | `/goals/{goalId}/withdraw` | Própria Criança | Retira coins do cofrinho de volta para o saldo disponível. |
| `POST` | `/goals/{goalId}/complete` | Própria Criança | Conclui uma meta que atingiu 100% (ou libera coins para resgate). |

---

## 7. Notificações Push (`/devices`)

| Método | Endpoint | Acesso | Descrição |
|---|---|---|---|
| `POST` | `/devices/register` | Autenticado | Registra ou atualiza `expo_push_token` do aparelho atual. |
| `DELETE` | `/devices/unregister` | Autenticado | Desativa token no logout. |

---

## 8. Rotina Agendada (Cron Hostinger)

- Script CLI (não exposto via HTTP): `php /home/SEU_USUARIO/mykids-backend/cron/cleanup_photos.php`
- Frequência recomendada no hPanel Hostinger: **Diariamente às 03:00** (`0 3 * * *`).
- Ação: remove arquivos físicos com `photo_status = 'stored'` enviados há mais de 15 dias, atualiza `photo_status = 'deleted_expired'`, `photo_path = NULL`, e registra resumo em `audit_logs`.
