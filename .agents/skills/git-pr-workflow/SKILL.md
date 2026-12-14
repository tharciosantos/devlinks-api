---
name: git-pr-workflow
description: GitHub Flow, Conventional Commits, and Gold Standard Pull Request template for DevLinks API. Use when creating branches, committing changes, or opening a Pull Request.
---

# Git & Pull Request Workflow — DevLinks API

## Branches e Commits

- Sempre partir da `main` atualizada (`git checkout main && git pull origin main`).
- Padrão de branch: `feat/`, `fix/`, `refactor/`, `docs/`, `chore/`, `test/`.
- Nunca commitar direto na `main` nem usar `git push --force`.
- Commits atômicos em Conventional Commits: `tipo(escopo): descrição concisa (≤ 72 chars)`.

## Pull Request (Gold Standard)

- **Título:** `tipo(escopo): descrição concisa no presente do indicativo (≤ 72 chars)`.
- **Sem emojis** no título, cabeçalhos ou listas.
- **Resumo:** 1 a 3 frases densas citando endpoints, controllers ou middlewares afetados.
- **Changelog:** verbos na 3ª pessoa do presente (_Adiciona_, _Atualiza_, _Corrige_, _Remove_, _Valida_). Agrupar apenas pelas categorias presentes.
- **Como Testar:** passos reprodutíveis com `npm test` / `npm run dev` e endpoints exatos.
- **Checklist:** executar os comandos no terminal (exit code 0) antes de marcar `[x]`.

### Template Oficial

```markdown
## Resumo

<!-- 1 a 3 frases diretas explicando o que mudou, rotas/controllers afetados e o impacto. -->

## Tipo de Mudança

- [ ] Feature
- [ ] Fix
- [ ] Refactor
- [ ] Docs
- [ ] Test
- [ ] Chore

## Changelog

### Features

- <!-- Verbo no presente + entrega objetiva -->

## Como Testar

1. Rode `npm test` para validar a suíte de integração em memória.
2. Rode `npm run dev` e valide `<!-- endpoint -->`.

## Checklist

- [ ] Testes de integração passam (`npm test`)
- [ ] Servidor inicia sem erros (`npm start`)
- [ ] Apenas arquivos do escopo alterados
```
