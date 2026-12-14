# AGENTS.md — DevLinks API

## Visão Geral

- Back-end RESTful do DevLinks (consumido por `devlinks-web`) em Node.js `>=22.23.4` (ESM `"type": "module"`), Express 5, MongoDB + Mongoose 9, JWT (`jsonwebtoken`) + `bcrypt`, Zod 4, Multer + Cloudinary e `express-rate-limit`.
- Testes: Vitest + Supertest + `mongodb-memory-server` em `tests/user.test.js`.

## Comandos de Validação

Rodar antes de commitar/abrir PR:

```bash
npm test    # Suíte de integração em memória (CI roda npm ci && npm test)
```

- Dev: `npm run dev` (`node --env-file=.env --watch index.js`) | Produção: `npm start` (`node index.js`) | Watch: `npm run test:watch`.

## Guardrails Críticos

- **Segurança & Ownership:** o campo `password` nunca deve aparecer nas respostas da API. Nas rotas `PUT /usuario/:id` e `DELETE /usuario/:id`, sempre validar `String(id) === String(req.usuarioId)` (`403 Forbidden` caso contrário).
- **Payload restrito:** `PUT /usuario/:id` aceita apenas `name`, `email`, `password` e `profession` (nunca `avatar` ou `links`).
- **Validação & Erros:** toda entrada usa schemas Zod (`src/validations/userValidation.js`); erros `CastError` de ObjectId são tratados no error handler global em `src/app.js` (`400`).
- **Rate limit:** configurado em `src/routes.js` (`/login` 5/15min, `/usuario` 3/1h) e desativado automaticamente quando `NODE_ENV === 'test'`.
- **Variáveis de ambiente:** nunca expor `.env` ou segredos; novas variáveis obrigatórias devem entrar em `.env.example` e `README.md`.
- **Git:** nunca commitar direto na `main` nem usar `--force`.

## Referências Sob Demanda

Leia apenas quando a tarefa exigir:

- Variáveis de ambiente: `.env.example`
- Endpoints e exemplos de uso: `README.md`
- Fluxo Git, Conventional Commits e template de PR: `.agents/skills/git-pr-workflow/SKILL.md`
