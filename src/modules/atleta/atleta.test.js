import { jest, describe, test, expect, beforeEach } from "@jest/globals";
import express from "express";
import request from "supertest";

const ATLETA_ID = "44444444-4444-4444-8444-444444444444";
const TIME_ID = "33333333-3333-4333-8333-333333333333";

const atletaServiceMock = {
  getAll: jest.fn(),
  getById: jest.fn(),
  getByTime: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn()
};

jest.unstable_mockModule("./atleta.service.js", () => ({
  default: atletaServiceMock
}));

jest.unstable_mockModule("../../shared/auth.middleware.js", () => ({
  autenticar: (req, res, next) => {
    req.usuario = { id: "11111111-1111-4111-8111-111111111111" };
    next();
  },
  validarUuidParam: () => (req, res, next) => next()
}));

const { default: atletaRoutes } = await import("./atleta.routes.js");

const app = express();
app.use(express.json());
app.use("/atletas", atletaRoutes);

app.use((error, req, res, next) => {
  res.status(error.status || 500).json({ mensagem: error.message });
});

describe("Testes das rotas de Atleta", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Deve listar todos os atletas", async () => {
    const atletas = [{ id: ATLETA_ID, nome: "Ronaldo", nota: 94, timeId: TIME_ID }];
    atletaServiceMock.getAll.mockResolvedValue(atletas);

    const response = await request(app).get("/atletas");
    expect(response.status).toBe(200);
    expect(response.body).toEqual(atletas);
  });

  test("Deve listar os atletas de um time", async () => {
    const atletas = [{ id: ATLETA_ID, nome: "Ronaldo", nota: 94, timeId: TIME_ID }];
    atletaServiceMock.getByTime.mockResolvedValue(atletas);

    const response = await request(app).get(`/atletas/time/${TIME_ID}`);
    expect(response.status).toBe(200);
    expect(atletaServiceMock.getByTime).toHaveBeenCalledWith(TIME_ID);
  });

  test("Deve buscar um atleta pelo ID", async () => {
    const atleta = { id: ATLETA_ID, nome: "Ronaldo", nota: 94, timeId: TIME_ID };
    atletaServiceMock.getById.mockResolvedValue(atleta);

    const response = await request(app).get(`/atletas/${ATLETA_ID}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual(atleta);
  });

  test("Deve cadastrar um atleta", async () => {
    const dados = { nome: "Ronaldo", nota: 94, timeId: TIME_ID };
    const novoAtleta = { id: ATLETA_ID, ...dados };
    atletaServiceMock.create.mockResolvedValue(novoAtleta);

    const response = await request(app).post("/atletas").send(dados);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      mensagem: "Atleta cadastrado com sucesso!",
      atleta: novoAtleta
    });
  });

  test("Deve atualizar um atleta", async () => {
    const dados = { nome: "Ronaldo Fenômeno", nota: 95 };
    const atletaAtualizado = { id: ATLETA_ID, ...dados, timeId: TIME_ID };
    atletaServiceMock.update.mockResolvedValue(atletaAtualizado);

    const response = await request(app).put(`/atletas/${ATLETA_ID}`).send(dados);
    expect(response.status).toBe(200);
    expect(atletaServiceMock.update).toHaveBeenCalledWith(ATLETA_ID, dados);
  });

  test("Deve excluir um atleta", async () => {
    atletaServiceMock.delete.mockResolvedValue(undefined);

    const response = await request(app).delete(`/atletas/${ATLETA_ID}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensagem: "Atleta excluído com sucesso!" });
  });

});
