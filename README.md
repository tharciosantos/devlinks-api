# DevLinks API

**API REST de perfis e links** — cadastro, login com JWT, gerenciamento de links e upload de avatar para o DevLinks Web. Node.js 22, Express 5, MongoDB/Mongoose, Zod e Cloudinary.

[![CI](https://github.com/tharciosantos/devlinks-api/actions/workflows/ci.yml/badge.svg)](https://github.com/tharciosantos/devlinks-api/actions/workflows/ci.yml)
[![Node.js 22](https://img.shields.io/badge/Node.js-22-339933)](https://nodejs.org)
[![Express 5](https://img.shields.io/badge/Express-5-000000)](https://expressjs.com)
[![15 testes](https://img.shields.io/badge/testes-15-green)](#qualidade-e-testes)

Uma pessoa com perfil de desenvolvedor quer ter uma página pública com seus links — GitHub, LinkedIn, portfólio — e um avatar. Essa página não pode expor a senha de quem a criou, nem deixar ninguém editar o link alheio. A DevLinks API é o back-end que sustenta isso: autenticação, autorização por dono do recurso, validação de entrada e um perfil público que só mostra o que deve ser mostrado.

**Projeto pessoal de portfólio**, com deploy ativo no Render e consumido pelo [DevLinks Web](https://devlinks-web-api.vercel.app/).

---

## Demonstração

| | |
|---|---|
| **Aplicação** | [devlinks-web-api.vercel.app](https://devlinks-web-api.vercel.app/) — front-end consumindo esta API |
| **API** | [minha-api-lih7.onrender.com](https://minha-api-lih7.onrender.com/) |
| **Front-end (repo)** | [tharciosantos/devlinks-web](https://github.com/tharciosantos/devlinks-web) |

A API roda no plano gratuito do Render, que **suspende a instância após 15 minutos sem acesso**. A primeira requisição depois disso demora cerca de 20 a 30 segundos para acordar — não é falha.

Teste rápido, sem cadastro:

```bash
curl https://minha-api-lih7.onrender.com/
# {"message":"Bateu na rota inicial"}

curl https://minha-api-lih7.onrender.com/p/<id-de-um-usuario>
# perfil público: name, avatar, profession e links — e nada mais
```

**Demonstração pela interface** — Abra o [DevLinks Web](https://devlinks-web-api.vercel.app/) e escolha **Acesso Rápido de Demonstração** na tela de login para explorar um perfil com links cadastrados.

**Teste direto da API** — Crie sua própria conta com `POST /usuario`, faça login com `POST /login` e envie o JWT no cabeçalho `Authorization: Bearer <token>` nas rotas protegidas. A API valida os dados recebidos e verifica a propriedade do recurso antes de autorizar alterações em links. Para conferir o resultado público, consulte `GET /p/:id` sem enviar o token.

## Rotas de API

### Públicas

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/` | Indica que a API está respondendo |
| `POST` | `/usuario` | Cadastro — `name` (≥ 2), `email` válido, `password` (≥ 6) |
| `POST` | `/login` | Retorna um JWT com expiração de `JWT_EXPIRES` (padrão `1h`) |
| `GET` | `/p/:id` | Perfil público — só `name`, `avatar`, `profession` e `links` |

### Protegidas

O token vai no cabeçalho `Authorization: Bearer <token>`.

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/meu-perfil` | Perfil do token, sem o campo `password` |
| `PUT` | `/usuario/:id` | Atualiza `name`, `email`, `password`, `profession`; só os próprios dados |
| `DELETE` | `/usuario/:id` | Exclui a conta; só a própria |
| `PATCH` | `/usuario/foto` | Upload de avatar (`multipart/form-data`, campo `foto`) |
| `POST` | `/usuario/link` | Adiciona um link (`titulo`, `url` válida) |
| `DELETE` | `/usuario/link/:idLink` | Remove um link do próprio perfil |

Erros são sempre `{ "message": "..." }`: `400` para validação e id malformado, `401` sem token ou credencial inválida, `403` tentativa de editar ou excluir a conta de outro usuário, `404` recurso inexistente. Link alheio não recebe `403`: `POST /usuario/link` e `DELETE /usuario/link/:idLink` operam sempre sobre o usuário do token, então um id de link de outra conta simplesmente não encontra nada e a resposta é `200` com o perfil inalterado.

---

## Decisões de Projeto

Escolhas que moldam a API — cada uma tem um porquê, e a maioria veio de um problema concreto.

| Decisão | O que foi feito | Por quê |
|---|---|---|
| **Ownership comparado no servidor** | `PUT` e `DELETE /usuario/:id` comparam `id` do parâmetro com o `id` do token antes de tocar no banco | Sem isso, qualquer usuário autenticado editaria qualquer conta trocando o id na URL. O teste de `403` está na suíte e roda a cada PR |
| **Schemas Zod `.strict()` na edição** | A rota de edição recusa campos fora de `name`, `email`, `password`, `profession` | Sem `.strict()`, Zod ignora campos extras e um `{ "avatar": "..." }` ou `{ "links": [...] }` passaria — o cliente alteraria campos que não são dele |
| **Senha nunca trafega de volta** | `select("-password")` nas leituras e desestruturação nas respostas de escrita | Um perfil público ou um `GET /meu-perfil` que devolvesse o hash seria um vazamento silencioso. Nunca houve, mas só porque cada resposta faz a remoção — a suíte testa isso |
| **Hash no hook `pre('save')` do Mongoose** | O hash acontece no modelo, não no controller | Cadastro e troca de senha atravessam caminhos diferentes. O hook garante que nenhum caminho futuro salve senha em claro |
| **Rate limit por rota, com janelas diferentes** | Login: 5 tentativas a cada 15 min. Cadastro: 3 por hora, ambos em `express-rate-limit` com store em memória | São os dois abusos que importam numa API pública sem conta paga: força bruta de senha e criação em massa de contas. Como está em memória, protege uma instância — não é um limite distribuído |
| **Banco em memória nos testes** | `mongodb-memory-server` sobe um MongoDB efêmero a cada suíte | Os testes de integração rodam no CI sem Mongo Atlas. Cada PR valida as rotas de verdade, não mocks |

---

## Funcionalidades

### Usuários e autenticação

- **Cadastro** com validação Zod e checagem de e-mail duplicado antes da inserção.
- **Login** com `bcrypt.compare` e JWT assinado; expiração configurável por `JWT_EXPIRES`.
- **Ownership** em edição e exclusão: outro usuário recebe `403`.
- **E-mail único na edição** — se o e-mail muda, a API confere que ele não pertence a outra conta.
- **Edição restrita** aos quatro campos do cadastro; `avatar` e `links` só mudam pelas rotas próprias.
- **Rate limiting** em login e cadastro. O código desliga os limites quando `NODE_ENV=test`, mas o script `npm test` não define essa variável — localmente e no CI os limites ficam ativos, e a suíte não chega a exercitá-los.

### Perfis e links

- **Perfil público** por id, com o que a página pública precisa e nada mais.
- **Links vinculados ao token** — o `user_id` vem sempre do JWT, nunca do corpo, então não há como adicionar link na conta de outro.
- **Validação de link**: título obrigatório e URL com formato válido.

### Avatar

- **Upload via Multer → Cloudinary**, com `multer-storage-cloudinary`.
- **JPG, JPEG, PNG e WebP**, redimensionados para no máximo 500×500 no upload.

### Erros

- **Middleware único** em `src/app.js`: `CastError` do Mongoose (ObjectId malformado) vira `400`; o resto usa o `status` do erro, com fallback `500`.
- **Mensagens sem detalhe interno** — o cliente recebe o que errou, não o stack.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Runtime | Node.js 22 (`engines: >=22.23.4`) |
| Framework | Express 5 |
| Banco | MongoDB com Mongoose |
| Validação | Zod 4 |
| Autenticação | `jsonwebtoken` + `bcrypt` |
| Upload | Multer + Cloudinary |
| Testes | Vitest + Supertest + `mongodb-memory-server` |
| CI | GitHub Actions |

---

## Como Executar Localmente

**Pré-requisitos:** Node.js 22.23.4+ e uma conexão MongoDB (Atlas ou local). Uma conta Cloudinary só é necessária para testar o upload de avatar.

```bash
git clone https://github.com/tharciosantos/devlinks-api.git
cd devlinks-api
npm install
cp .env.example .env        # ou: Copy-Item .env.example .env (PowerShell)
npm run dev                 # http://localhost:3000
```

`npm run dev` usa `node --env-file=.env --watch`, então o `.env` é lido pelo próprio Node — não há `dotenv`.

### Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `MONGO_URL` | sim | String de conexão do MongoDB |
| `JWT_SECRET` | sim | Segredo que assina o token |
| `JWT_EXPIRES` | não | Expiração do token; padrão `1h` |
| `CLOUDINARY_CLOUD_NAME` | para upload | Cloud name da conta Cloudinary |
| `CLOUDINARY_API_KEY` | para upload | API key |
| `CLOUDINARY_API_SECRET` | para upload | API secret — **nunca** versionar |
| `PORT` | não | Porta HTTP; padrão `3000` |

O `.env` está no `.gitignore`. Nenhuma dessas variáveis tem valor padrão no código, exceto `JWT_EXPIRES` e `PORT`.

---

## Qualidade e Testes

**15 testes de integração** em `tests/user.test.js`, rodando contra um MongoDB em memória — sem banco externo, sem mock de `User`.

```bash
npm test          # roda a suíte uma vez
npm run test:watch
```

O CI (`.github/workflows/ci.yml`) roda `npm ci` e `npm test` em Node 22 a cada push e PR para a `main`.

Cenários cobertos: cadastro (sucesso, e-mail duplicado, payload inválido), login (sucesso, senha errada, e-mail inexistente), ownership em edição e exclusão (`403` para outro usuário), unicidade de e-mail na edição, rejeição de campos restritos, e ciclo completo de links (adição, URL inválida, remoção).

**Lacunas declaradas:**

- **Não há teste do upload de avatar.** Ele depende do Cloudinary e do Multer; exclusão de conta e exclusão de link também não têm caso dedicado — a suíte cobre os fluxos de usuário e links, não todos os caminhos.
- **Sem coverage configurado.**
- **Sem teste unitário dos schemas Zod isolados** — eles são exercitados pela integração.
- **Rate limit não é exercitado.** Os limites ficam ativos na suíte, mas nenhum teste os aciona.

---

## Estrutura

<details>
<summary><strong>Árvore de pastas</strong></summary>

```text
devlinks-api/
├── index.js                      # Sobe o servidor e conecta ao MongoDB
├── src/
│   ├── app.js                    # Express, CORS, rotas e middleware de erros
│   ├── routes.js                 # Mapeamento de rotas + rate limits
│   ├── db.js                     # Conexão Mongoose
│   ├── config/upload.js          # Multer → Cloudinary
│   ├── controllers/userController.js
│   ├── middlewares/
│   │   ├── auth.js               # Verifica o JWT e injeta req.usuarioId
│   │   └── validate.js           # Middleware de schemas Zod
│   ├── models/User.js            # Schema Mongoose + hook de hash
│   └── validations/userValidation.js
├── tests/user.test.js
├── .github/workflows/ci.yml
└── .env.example
```

</details>

---

## Próximos passos

- Refresh tokens com revogação de sessão.
- Documentação interativa com OpenAPI/Swagger.
- Migração incremental para TypeScript.

---

## Autor

**Tharcio Santos** — [GitHub](https://github.com/tharciosantos) · [LinkedIn](https://www.linkedin.com/in/tharcio-santos-dev/) · [Portfólio](https://tharcio-portfolio.vercel.app/)
