// Sobe um MongoDB em memoria, cria um usuario de teste e expoe as variaveis
// usadas pelo valor do servidor em `ci.env` (MONGO_URL, JWT_SECRET,
// JWT_EXPIRES, CI_E2E_USER, CI_E2E_PASS).
//
// O processo permanece vivo ate o CI encerra-lo, mantendo o mongod
// em memoria disponivel para o processo da API que o consome.
//
// Uso no CI (devlinks-web / scripts/ci-local.sh):
//   nohup node scripts/seed-ci.mjs > ../ci-seed.log 2>&1 &
//
// Uso local:
//   NODE_ENV=test npm run seed:ci
import fs from "node:fs";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { User } from "../src/models/User.js";

const email = process.env.CI_SEED_USER ?? "cypress_ci@devlinks.local";
const password = process.env.CI_SEED_PASS ?? "cypress-ci-local-123";
const jwtSecret = process.env.JWT_SECRET ?? "devlinks-ci-e2e-secret";
const jwtExpires = process.env.JWT_EXPIRES ?? "2h";

// Rodar em modo test garante que o rate limit de login/cadastro seja
// pulado na API (ver src/routes.js) durante a suíte de E2E.
process.env.NODE_ENV = "test";

// Em algumas maquinas Windows o caminho padrao (AppData/Local/Temp) nao
// permite ao mongod criar o diretorio de journal. Nesses casos, defina
// CI_MONGO_DB_PATH (no CI nao e necessario: o /tmp do runner e liberado).
const dbPathSobresscrito = process.env.CI_MONGO_DB_PATH;
if (dbPathSobresscrito) {
    fs.mkdirSync(dbPathSobresscrito, { recursive: true });
}
const opcoes = dbPathSobresscrito ? { instance: { dbPath: dbPathSobresscrito } } : {};

const server = await MongoMemoryServer.create(opcoes);
process.env.MONGO_URL = server.getUri("devlinks_ci");
await mongoose.connect(process.env.MONGO_URL);

// Usuário idempotente: a suíte pode ser repetida sem esbarrar no e-mail único.
await User.deleteOne({ email });
await User.create({ name: "CI E2E", email, password });

const arquivoEnv = process.env.CI_ENV_FILE ?? "ci.env";
fs.writeFileSync(
  arquivoEnv,
  [`MONGO_URL=${process.env.MONGO_URL}`, `JWT_SECRET=${jwtSecret}`, `JWT_EXPIRES=${jwtExpires}`, `CI_E2E_USER=${email}`, `CI_E2E_PASS=${password}`, ""].join("\n")
);

console.log("Seed concluida: MongoDB em memoria ativo, usuario de teste criado.");

// Mantem o processo (e o mongod em memoria) vivo ate o CI enviar o sinal.
await new Promise((resolve) => {
  const encerrar = async (sinal) => {
    console.log(`Recebeu ${sinal}, encerrando seed.`);
    await mongoose.disconnect();
    await server.stop();
    resolve();
  };
  process.on("SIGTERM", () => encerrar("SIGTERM"));
  process.on("SIGINT", () => encerrar("SIGINT"));
});
