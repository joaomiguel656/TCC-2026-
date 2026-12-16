import { jest, describe, test, expect, beforeEach } from "@jest/globals";
import express from "express";
import request from "supertest";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const REG_ID = "99999999-9999-4999-8999-999999999999";
const ESC_ID = "77777777-7777-4777-8777-777777777777";
const ATLETA_ID = "44444444-4444-4444-8444-444444444444";
const POS_ID = "55555555-5555-4555-8555-555555555555";
const GIRO_ID = "88888888-8888-4888-8888-888888888888";

const escalacaoAtletaServiceMock = {
  getAll: jest.fn(),
  getById: jest.fn(),
  getByEscalacao: jest.fn(),
  create: jest.fn()
};

jest.unstable_mockModule("./escalacaoAtleta.service.js", () => ({
  default: escalacaoAtletaServiceMock
}));

jest.unstable_mockModule("../../shared/auth.middleware.js", () => ({
  autenticar: (req, res, next) => {
    req.usuario = { id: USER_ID };
    next();
  },
  validarUuidParam: () => (req, res, next) => next()
}));

const { default: escalacaoAtletaRoutes } =
  await import("./escalacaoAtleta.routes.js");

const app = express();
app.use(express.json());
app.use("/escalacao-atletas", escalacaoAtletaRoutes);

app.use((error, req, res, next) => {
  res.status(error.status || 500).json({ mensagem: error.message });
});

describe("Testes das rotas de EscalaçãoAtleta", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Deve listar todos os registros", async () => {
    const registros = [{ id: REG_ID, escalacaoId: ESC_ID, atletaId: ATLETA_ID }];
    escalacaoAtletaServiceMock.getAll.mockResolvedValue(registros);

    const response = await request(app).get("/escalacao-atletas");
    expect(response.status).toBe(200);
    expect(response.body).toEqual(registros);
  });

  test("Deve buscar um registro pelo ID", async () => {
    const registro = { id: REG_ID, escalacaoId: ESC_ID, atletaId: ATLETA_ID };
    escalacaoAtletaServiceMock.getById.mockResolvedValue(registro);

    const response = await request(app).get(`/escalacao-atletas/${REG_ID}`);
    expect(response.status).toBe(200);
    expect(escalacaoAtletaServiceMock.getById).toHaveBeenCalledWith(REG_ID, USER_ID);
  });

  test("Deve listar os atletas de uma escalação", async () => {
    const registros = [{ id: REG_ID, escalacaoId: ESC_ID, atletaId: ATLETA_ID }];
    escalacaoAtletaServiceMock.getByEscalacao.mockResolvedValue(registros);

    const response = await request(app).get(`/escalacao-atletas/escalacao/${ESC_ID}`);
    expect(response.status).toBe(200);
    expect(escalacaoAtletaServiceMock.getByEscalacao).toHaveBeenCalledWith(ESC_ID, USER_ID);
  });

  test("Deve adicionar um atleta à escalação", async () => {
    const dados = {
      escalacaoId: ESC_ID,
      atletaId: ATLETA_ID,
      posicaoId: POS_ID,
      giroId: GIRO_ID
    };
    const novoRegistro = { id: REG_ID, ...dados, numeroVaga: 1 };
    escalacaoAtletaServiceMock.create.mockResolvedValue(novoRegistro);

    const response = await request(app).post("/escalacao-atletas").send(dados);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      mensagem: "Atleta adicionado à escalação com sucesso!",
      registro: novoRegistro
    });
    expect(escalacaoAtletaServiceMock.create).toHaveBeenCalledWith(dados, USER_ID);
  });

});
