# 06 — Guia de GitHub, Branches e Controle de Etapas

Para manter o desenvolvimento organizado, rastreável e transparente (seguindo boas práticas de engenharia e controle via GitHub), o **MyKids** adota o fluxo abaixo:

---

## 1. Estratégia de Branches

- `main`: branch principal estável (releases e versões prontas para produção/deploy).
- `develop`: branch de integração das entregas da fase atual.
- Branches de trabalho (sempre criadas a partir de `develop`):
  - `feat/<numero-issue>-descricao-curta` — novas funcionalidades (ex.: `feat/12-api-auth-jwt`)
  - `fix/<numero-issue>-descricao-curta` — correções de bugs (ex.: `fix/25-timezone-task-date`)
  - `docs/<descricao-curta>` — atualizações de documentação (ex.: `docs/contrato-api-v1`)
  - `chore/<descricao-curta>` — manutenção, setup e configuração (ex.: `chore/setup-expo-router`)

---

## 2. Padrão de Commits (Conventional Commits)

Formato: `<tipo>(<escopo>): <mensagem clara no imperativo>`

| Tipo | Quando usar |
|---|---|
| `feat` | Nova funcionalidade (`feat(backend): implementa login infantil por codigo`) |
| `fix` | Correção de bug (`fix(mobile): corrige compressao de foto no Android`) |
| `docs` | Documentação (`docs: adiciona modelagem MySQL e contrato da API`) |
| `refactor` | Refatoração sem alterar comportamento |
| `test` | Testes automatizados |
| `chore` | Configurações, scripts, dependências, CI/CD |

---

## 3. Fluxo de Controle por Etapas no GitHub

1. **Milestones**: cada Fase (`M0` a `M7`) corresponde a uma Milestone no GitHub.
2. **Issues**: cada item do checklist em [05-roadmap-e-etapas.md](05-roadmap-e-etapas.md) vira uma Issue com labels (`backend`, `mobile`, `database`, `docs`, `enhancement`, `bug`) vinculada à sua Milestone.
3. **Pull Requests**: cada entrega abre um PR referenciando a Issue (`Closes #<id>`) utilizando o template em `.github/pull_request_template.md`.
4. **Registro contínuo**: ao finalizar cada etapa ou entrega relevante, atualizamos:
   - [docs/diario-de-etapas.md](diario-de-etapas.md) (o que foi feito, decisões técnicas e próximos passos)
   - [docs/05-roadmap-e-etapas.md](05-roadmap-e-etapas.md) (marcação dos itens concluídos)
   - [CHANGELOG.md](../CHANGELOG.md) (resumo versionado das mudanças)
