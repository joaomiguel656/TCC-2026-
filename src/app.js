import express from "express";
import cors from "cors";

// Importação das rotas
import timeRoutes from "./modules/time/time.routes.js";
import giroRoutes from "./modules/giro/giro.routes.js";
import escalacaoRoutes from "./modules/escalacoes/escalacao.routes.js";
import atletaRoutes from "./modules/atleta/atleta.routes.js";
import escalacaoAtletaRoutes from "./modules/escalacao_atletas/escalacaoAtleta.routes.js";
import posicaoRoutes from "./modules/posicao/posicao.routes.js";
import usuarioRoutes from "./modules/usuario/usuario.routes.js";
import formacaoRoutes from "./modules/formacoes/formacao.routes.js";
import campeonatoRoutes from "./modules/campeonato/campeonato.routes.js";
import partidaRoutes from "./modules/partida/partida.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";

// Criação da aplicação Express
const app = express();

const defaultOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001"
];

const authorized = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean)
  : defaultOrigins;

// Middlewares globais
app.use(cors({
  origin: authorized,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json());

// Rota inicial / health check (antes do middleware 404)
app.get("/api", (req, res) => {
  return res.status(200).json({
    mensagem: "API do projeto funcionando corretamente!"
  });
});

// Registro das rotas
app.use("/api/times", timeRoutes);
app.use("/api/giros", giroRoutes);
app.use("/api/escalacoes", escalacaoRoutes);
app.use("/api/atletas", atletaRoutes);
app.use("/api/escalacao-atletas", escalacaoAtletaRoutes);
app.use("/api/posicoes", posicaoRoutes);
app.use("/api/usuarios", usuarioRoutes);
app.use("/api/formacoes", formacaoRoutes);
app.use("/api/campeonatos", campeonatoRoutes);
app.use("/api/partidas", partidaRoutes);
app.use("/api/auth", authRoutes);

// Middleware para rotas não encontradas
app.use((req, res) => {
  return res.status(404).json({
    mensagem: "Rota não encontrada."
  });
});

// Tratamento global de erros
app.use((error, req, res, next) => {
  const pgCode = error?.code || error?.cause?.code;

  if (pgCode === "22P02") {
    return res.status(400).json({
      mensagem: "Identificador ou formato de dado inválido."
    });
  }

  if (pgCode === "23505") {
    return res.status(409).json({
      mensagem: "Já existe um registro com esses dados."
    });
  }

  if (pgCode === "23503") {
    return res.status(409).json({
      mensagem: "Operação bloqueada por vínculo com outros registros."
    });
  }

  if (pgCode === "23514") {
    return res.status(400).json({
      mensagem: "Os dados informados violam uma regra de integridade."
    });
  }

  const status = Number.isInteger(error?.status) ? error.status : 500;

  if (status >= 500) {
    console.error(error);
    return res.status(500).json({
      mensagem: "Erro interno do servidor."
    });
  }

  return res.status(status).json({
    mensagem: error.message || "Erro na requisição."
  });
});

export default app;
