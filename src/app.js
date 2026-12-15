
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
import authRoutes from "./modules/auth/auth.routes.js"
// Criação da aplicação Express
const app = express();
const authorized = ["http://localhost:3000", "http://127.0.0.1:3000"];
// Middlewares globais
app.use(cors({
    origin: authorized,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json());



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
app.use("/api/auth", authRoutes);

// Middleware para rotas não encontradas
app.use((req, res) => {
    return res.status(404).json({
        mensagem: "Rota não encontrada."
    });
});

// Rota inicial
app.get("/api", (req, res) => {
    return res.status(200).json({
        mensagem: "API do projeto funcionando corretamente!"
    });
});

// Tratamento global de erros
app.use((error, req, res, next) => {
    console.error(error);

    return res.status(error.status || 500).json({
        mensagem: error.message || "Erro interno do servidor."
    });
});

export default app;
