# 01 — Visão do Produto, Requisitos e Regras de Negócio

## 1. Visão Geral

O **MyKids** é um aplicativo mobile gamificado voltado para famílias com crianças e pré-adolescentes. Ele resolve dois desafios do cotidiano familiar:

1. **Disciplina e rotina diária**: transformar tarefas domésticas e escolares (ex.: arrumar a cama, lavar a louça, fazer lição de casa) em missões claras e recompensadoras.
2. **Educação financeira infantil**: ensinar na prática o vínculo entre esforço, ganho de moedas (**coins**), poupança (**cofrinho de metas**) e conversão em dinheiro real (**mesada**).

A arquitetura é construída desde o primeiro dia com uma API REST desacoplada para permitir, em fases futuras, um **CMS Web** para administração de todo o ecossistema (métricas globais, catálogo padrão de tarefas/avatares, planos e suporte).

---

## 2. Personas e Perfis de Acesso

| Perfil | Objetivo Principal | Forma de Acesso |
|---|---|---|
| **Responsável (Pai/Mãe)** | Cadastrar filhos, criar tarefas, validar execuções com foto, gerenciar níveis/prêmios e controlar a mesada. | E-mail + senha (JWT). Define também um **PIN de 4 dígitos** para o modo compartilhado. |
| **Criança (Filho/Filha)** | Ver tarefas do dia/semana, enviar fotos das atividades feitas, acompanhar XP/nível, guardar no cofrinho e pedir resgate de mesada. | **Celular próprio**: código de acesso gerado pelo responsável. **Celular do responsável**: troca rápida de perfil (retorno exige PIN do responsável). |
| **Admin CMS (Futuro)** | Administrar o ecossistema, planos, catálogo global de missões/avatares e auditoria. | Painel Web consumindo `/api/v1/admin/*` (previsto na arquitetura). |

---

## 3. Requisitos Funcionais (RF)

### 3.1. Autenticação, Família e Perfis
- **RF01** — Cadastro de conta do responsável (nome, e-mail, senha, nome da família e fuso horário padrão `America/Sao_Paulo`).
- **RF02** — Login e logout do responsável com autenticação via token JWT.
- **RF03** — Configuração de PIN de 4 dígitos do responsável para habilitar e proteger o **Modo Dispositivo Compartilhado**.
- **RF04** — Cadastro, edição e desativação de perfis de crianças vinculados à família (nome, apelido, data de nascimento opcional, avatar).
- **RF05** — Geração automática de um **código de acesso único** por criança (ex.: `MK-482917`) com opção de o responsável regenerar o código a qualquer momento (invalidando sessões antigas daquele código).
- **RF06** — Login da criança em dispositivo próprio utilizando apenas o código fornecido pelo responsável.
- **RF07** — Troca para o "Modo Criança" diretamente dentro do app logado pelo responsável, bloqueando a volta ao "Modo Responsável" mediante digitação do PIN.

### 3.2. Gestão de Tarefas (Painel do Responsável)
- **RF08** — Cadastrar tarefas informando: título, descrição/instruções, categoria/ícone, recompensa em **coins**, recompensa em **XP**, e exigência de foto (padrão: obrigatória).
- **RF09** — Definir recorrência da tarefa:
  - **Avulsa**: data específica (`once`).
  - **Diária**: todos os dias (`daily`).
  - **Dias da semana**: combinação de seg/ter/qua/qui/sex/sáb/dom (`weekly_days`).
- **RF10** — Atribuir a tarefa a **uma criança específica** ou a **múltiplas crianças** cadastradas na família.
- **RF11** — Editar, pausar/ativar ou arquivar tarefas cadastradas (preservando o histórico das execuções já concluídas).
- **RF12** — Visualizar painel consolidado com o status das tarefas de cada filho no dia e na semana (pendentes, em análise, aprovadas, reprovadas, não realizadas).

### 3.3. Execução de Tarefas (Painel da Criança)
- **RF13** — Exibir painel inicial infantil com: avatar, nível atual, barra de progresso de XP, saldo disponível de coins, coins no cofrinho, sequência de dias (streak) e resumo das tarefas de hoje.
- **RF14** — Exibir visão da **semana atual** (segunda a domingo) e visão detalhada das **tarefas do dia**.
- **RF15** — Permitir interação **exclusivamente nas tarefas do dia atual**. Tarefas de dias anteriores ficam bloqueadas (somente leitura) e tarefas de dias futuros ficam apenas para consulta.
- **RF16** — Ao concluir uma tarefa do dia, a criança deve:
  1. Tirar ou selecionar uma **foto comprobatória** (automaticamente redimensionada e comprimida em baixa resolução pelo app antes do envio).
  2. Opcionalmente escrever um breve comentário sobre a atividade.
  3. Confirmar o envio, mudando o status da tarefa para **Em análise (`in_review`)**.
- **RF17** — Exibir claramente o resultado após a análise do responsável:
  - **Aprovada**: destaca coins e XP ganhos.
  - **Reprovada**: exibe o motivo informado pelo responsável e, se permitido, botão para refazer e reenviar **ainda no mesmo dia**.

### 3.4. Validação e Ciclo de Vida de Imagens
- **RF18** — Listar no painel do responsável todas as tarefas com status `in_review`, exibindo foto enviada, comentário da criança, data/hora e recompensas previstas.
- **RF19** — Permitir que o responsável **aprove** ou **reprove** a tarefa (com feedback opcional e toggle "permitir reenvio hoje").
- **RF20** — **Exclusão imediata da foto após validação**: assim que o responsável aprova ou reprova a tarefa, o arquivo de imagem é removido permanentemente do servidor e o registro passa a indicar `photo_status = 'deleted_on_review'`.
- **RF21** — **Exclusão automática após 15 dias**: uma rotina agendada (Cron Job diário) remove do servidor qualquer foto cujo upload tenha mais de 15 dias, marcando `photo_status = 'deleted_expired'`.
- **RF22** — Sempre que a foto não existir mais no servidor (`deleted_on_review` ou `deleted_expired`), os apps (Responsável e Criança) exibem uma **ilustração/imagem padrão embutida no próprio aplicativo**.

### 3.5. Gamificação (XP, Níveis, Prêmios e Streak)
- **RF23** — Creditar **XP** e **coins** automaticamente quando uma tarefa é aprovada.
- **RF24** — Calcular automaticamente a subida de nível com base no XP acumulado (o nível nunca regride ao gastar coins).
- **RF25** — Permitir que o responsável cadastre **prêmios por nível** (ex.: Nível 2 = escolher o filme de sexta, Nível 5 = passeio no parque/sorvete), podendo ser válidos para toda a família ou personalizados por filho.
- **RF26** — Ao atingir um novo nível, desbloquear o prêmio correspondente, notificar ambos e permitir que o responsável marque o prêmio como **entregue**.
- **RF27** — Contabilizar **streak (sequência de dias)** quando a criança cumpre suas tarefas do dia.

### 3.6. Educação Financeira (Mesada, Extrato e Cofrinho)
- **RF28** — Permitir que o responsável configure a **taxa de conversão** da família (ex.: `100 coins = R$ 10,00`, ou seja, `10 coins = R$ 1,00`) e valor mínimo para resgate.
- **RF29** — Permitir que a criança solicite **resgate de coins por mesada**, informando quantas coins deseja trocar (dentro do saldo disponível) e visualizando a equivalência em reais (R\$).
- **RF30** — Permitir que o responsável **aprove/pague** ou **recuse** o resgate. Se recusado, as coins voltam integralmente ao saldo disponível da criança.
- **RF31** — Exibir **extrato financeiro detalhado** (entradas por tarefas aprovadas, depósitos/retiradas no cofrinho, resgates de mesada e bônus manuais).
- **RF32** — **Cofrinho de Metas**: a criança pode criar metas de poupança (título, ícone, meta em coins), transferir coins do saldo disponível para o cofrinho, resgatar de volta para o saldo se mudar de ideia, e concluir a meta ao atingir 100%.

### 3.7. Notificações Push
- **RF33** — Enviar notificação push ao responsável quando uma criança enviar tarefa para análise ou solicitar resgate de mesada.
- **RF34** — Enviar notificação push à criança (se estiver em dispositivo próprio) quando uma tarefa for aprovada/reprovada, um prêmio de nível for desbloqueado ou um resgate de mesada for aprovado/pago.

---

## 4. Regras de Negócio (RN)

- **RN01 — Validação temporal no servidor**: A verificação de "somente tarefas do dia atual" é feita obrigatoriamente pelo servidor utilizando a data corrente no fuso horário configurado da família (`families.timezone`), impedindo fraude por alteração manual do relógio do smartphone.
- **RN02 — Imutabilidade de dias passados**: Uma tarefa de um dia anterior não concluída assume status efetivo `missed` (não realizada) e não pode ser submetida retroativamente.
- **RN03 — Reprovação e reenvio**: Se o responsável reprovar uma tarefa e marcar `allow_resubmit = true`, a criança só pode reenviar **dentro do mesmo dia calendário** da tarefa. Passada a meia-noite (fuso da família), o reenvio fecha.
- **RN04 — Separação entre XP e Coins**:
  - `xp_total` só aumenta (ou é ajustado em caso de estorno administrativo) e determina `current_level`.
  - `coins_balance` representa o saldo livre para resgate ou depósito em metas.
  - `coins_locked_goals` representa o total reservado nos cofrinhos ativos.
- **RN05 — Fórmula padrão de progressão de níveis**:
  - Nível 1 inicia em `0 XP`.
  - XP necessário para subir do nível `N` para `N + 1`: `100 * N` (ex.: Nível 2 = 100 XP acumulados, Nível 3 = 300 XP, Nível 4 = 600 XP, Nível 5 = 1000 XP). Fácil de entender e balanceado para tarefas de 10 a 50 XP.
- **RN06 — Reserva de coins no resgate**: Ao solicitar um resgate de mesada, as coins são imediatamente debitadas do `coins_balance` (para evitar gasto duplo). Se o responsável recusar o resgate, uma transação de estorno devolve as coins ao `coins_balance`.
- **RN07 — Integridade do extrato (Ledger)**: Toda alteração em `coins_balance` deve obrigatoriamente gerar um registro em `coin_transactions` dentro da mesma transação SQL (`BEGIN ... COMMIT`).
- **RN08 — Independência entre filhos em tarefas compartilhadas**: Quando uma tarefa é atribuída a 2 filhos, cada filho possui sua própria ocorrência diária (`task_executions`), foto, status de aprovação e recompensa.
- **RN09 — Limite de imagem**: Fotos enviadas pelo app devem ter no máximo **800px** no lado maior, formato JPEG/WebP e tamanho máximo aceito pela API de **500 KB** (alvo típico após compressão no app: 60–120 KB).
- **RN10 — Política de retenção de fotos**:
  - Aprovou ou reprovou -> deleta o arquivo físico no servidor imediatamente.
  - Ficou em análise sem revisão por 15 dias -> Cron Job deleta o arquivo físico automaticamente.
  - Nenhuma foto de evidência permanece no servidor após validação ou após 15 dias.

---

## 5. Requisitos Não-Funcionais (RNF)

- **RNF01 — Compatibilidade Hostinger**: Backend em PHP 8.1+ usando apenas extensões nativas comuns em hospedagem compartilhada (`PDO_MySQL`, `openssl`, `fileinfo`, `json`, `curl`, `mbstring`), sem dependência de processos daemon contínuos.
- **RNF02 — Segurança e LGPD (Proteção de Menores)**:
  - Senhas e PINs armazenados com `password_hash(..., PASSWORD_BCRYPT)`.
  - Fotos armazenadas **fora de pastas publicamente indexáveis** e servidas somente via endpoint autenticado (`GET /api/v1/executions/{id}/photo`) validando se o usuário pertence à mesma família.
  - Exclusão agressiva de fotos (RN10) minimizando armazenamento de imagens de menores/residências.
  - HTTPS obrigatório em produção.
- **RNF03 — Consistência transacional**: Operações críticas (aprovação de tarefa, transferência de cofrinho, solicitação/recusa de resgate) executadas em transações InnoDB com `SELECT ... FOR UPDATE`.
- **RNF04 — Usabilidade infantil**: Interface da criança com botões grandes, alto contraste, cores alegres, feedback visual imediato e textos curtos e claros.
- **RNF05 — Preparação para CMS**: Todos os dados isolados por `family_id`, API versionada (`/api/v1`) e tabela de `audit_logs` desde o início.
