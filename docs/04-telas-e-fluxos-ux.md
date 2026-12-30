# 04 — Mapa de Telas, Fluxos e Diretrizes de UX

## 1. Fluxo Principal de Entrada e Troca de Perfis

```mermaid
flowchart TD
    Splash["Splash / Verificacao de Sessao"] --> Welcome["Boas-vindas: Quem vai usar?"]
    Welcome -->|"Sou Responsavel"| ParentLogin["Login / Cadastro do Responsavel"]
    Welcome -->|"Sou Crianca"| ChildCode["Digitar Codigo de Acesso (ex: MK-482917)"]

    ParentLogin --> ParentTabs["Painel do Responsavel (Tabs)"]
    ChildCode --> ChildTabs["Painel da Crianca (Tabs)"]

    ParentTabs -->|"Ativar Modo Crianca (Celular Compartilhado)"| SelectChild["Escolher Filho"]
    SelectChild --> ChildTabsShared["Painel da Crianca (Modo Compartilhado)"]
    ChildTabsShared -->|"Botao Sair / Area dos Pais"| PinModal["Modal PIN de 4 Digitos"]
    PinModal -->|"PIN Correto"| ParentTabs
```

---

## 2. Mapa de Telas — Modo Responsável

Navegação por **Bottom Tabs** (4 abas principais):

1. **Início (Resumo da Família)**
   - Saudação e data atual.
   - Cards rápidos dos filhos (avatar, nível, coins, progresso das tarefas de hoje `3/5`).
   - Banner de alerta para **Tarefas aguardando aprovação** (com contador) e **Pedidos de resgate pendentes**.
   - Atalho rápido **"Usar como Criança"** (modo compartilhado).

2. **Aprovar (Fila de Validação)**
   - Lista de tarefas enviadas pelas crianças (`in_review`).
   - Ao abrir uma tarefa:
     - Foto enviada (zoom leve) + nota da criança + horário.
     - Botão verde **Aprovar (+X coins / +Y XP)** e botão vermelho **Reprovar** (abre campo de feedback + switch *"Permitir refazer hoje"*).
     - Aviso sutil: *"Ao validar, a foto é apagada automaticamente para proteger a privacidade."*

3. **Tarefas (Gestão)**
   - Lista de tarefas cadastradas com filtro por filho e recorrência.
   - Botão flutuante **+ Nova Tarefa**: título, ícone, descrição, coins, XP, recorrência (avulsa / diária / dias da semana), exigência de foto, seleção de 1 ou mais filhos.
   - Visualização em calendário semanal para acompanhar quem fez e quem não fez.

4. **Família & Mesada (Gestão Geral)**
   - **Filhos**: cadastrar filho, ver/copiar/compartilhar código de acesso, regenerar código.
   - **Mesada & Resgates**: configurar taxa de conversão (`coins -> R$`), aprovar/marcar como pago pedidos de resgate, dar bônus manual, consultar extrato de cada filho.
   - **Níveis & Prêmios**: cadastrar prêmios por nível e marcar prêmios desbloqueados como entregues.
   - **Segurança**: configurar/alterar PIN de 4 dígitos, fuso horário e sair.

---

## 3. Mapa de Telas — Modo Criança

Interface lúdica, colorida, botões grandes e linguagem motivadora. Navegação por **Bottom Tabs** (4 abas):

1. **Missões (Hoje & Semana)**
   - Cabeçalho gamificado: Avatar + Nome + **Nível X** + barra de XP animada + **Saldo de Coins** + ícone de fogo do **Streak**.
   - **Seletor da Semana (Seg a Dom)** no topo:
     - **Dia de hoje** em destaque: cards interativos com botão **"Concluir Missão"**.
     - **Dias passados**: visual acinzentado/selado com badge (`Aprovada`, `Em análise`, `Não feita`) — sem botão de envio.
     - **Dias futuros**: visual "Em breve" com cadeado — somente visualização para a criança se planejar.
   - **Tela de Envio da Missão** (somente hoje):
     - Instruções da tarefa + recompensa (`+20 coins`, `+30 XP`).
     - Botão grande **"Tirar Foto da Missão"** (abre câmera com compressão automática em baixa resolução; fallback para galeria se necessário).
     - Campo opcional *"Quer contar como foi?"*.
     - Botão **"Enviar para aprovação"**.
   - **Detalhe da Missão já enviada**:
     - Se `in_review`: mostra a foto enviada + status *"Aguardando aprovação"*.
     - Se `approved`: celebração visual + coins/XP ganhos + ilustração padrão (já que a foto foi removida após validação).
     - Se `rejected`: mostra o recado do responsável + ilustração padrão + botão **"Tentar novamente hoje"** (quando `allow_resubmit = true` e ainda for hoje).

2. **Carteira (Mesada & Extrato)**
   - Cartão grande com saldo de **Coins Disponíveis** + valor aproximado em **R\$** (conforme taxa da família).
   - Botão **"Pedir Mesada (Resgatar Coins)"**: slider ou campo numérico com prévia instantânea do valor em reais e lista de pedidos anteriores (`Pendente`, `Pago`, `Recusado`).
   - **Extrato**: histórico claro com ícones (+ tarefas, - resgates, cofrinho).

3. **Cofrinho (Metas)**
   - Lista de metas da criança (ex.: *"Jogo Novo — 120 / 200 coins"* com barra de progresso colorida).
   - Botão **+ Nova Meta**.
   - Ações rápidas dentro da meta: **Guardar Coins** e **Retirar Coins**.

4. **Prêmios (Jornada de Níveis)**
   - Trilha visual de níveis (`Nível 1 -> Nível 2 -> Nível 3 ...`) mostrando o prêmio de cada nível, quais já foram conquistados (`Aguardando entrega` / `Recebido`) e quantos XP faltam para o próximo.

---

## 4. Diretrizes de Design Visual

- **Identidade dupla harmoniosa**:
  - **Modo Responsável**: limpo, organizado, tons de azul-índigo/ardósia com acentos vibrantes (foco em clareza e velocidade de aprovação).
  - **Modo Criança**: vibrante, acolhedor, cartões arredondados, moedas douradas, barras de progresso animadas e ilustrações amigáveis.
- **Asset Padrão de Foto Removida**: ilustração vetorial/PNG leve embutida no bundle do app (`assets/images/photo-cleared-placeholder.png`) com legenda amigável (*"Foto removida automaticamente após validação"* / *"Foto expirada após 15 dias"*).
- **Feedback háptico e sonoro leve** *(opcional)*: vibração suave ao concluir missão ou subir de nível.
