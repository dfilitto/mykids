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
