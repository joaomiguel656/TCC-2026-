import { jest, describe, test, expect, beforeEach } from "@jest/globals";
import express from "express";
import request from "supertest";

const POS_ID = "55555555-5555-4555-8555-555555555555";

const posicaoServiceMock = {
  getAll: jest.fn(),
  getById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn()
};

jest.unstable_mockModule("./posicao.service.js", () => ({
  default: posicaoServiceMock
}));

jest.unstable_mockModule("../../shared/auth.middleware.js", () => ({
  autenticar: (req, res, next) => {
    req.usuario = { id: "11111111-1111-4111-8111-111111111111" };
    next();
  },
  validarUuidParam: () => (req, res, next) => next()
}));

const { default: posicaoRoutes } = await import("./posicao.routes.js");

const app = express();
app.use(express.json());
app.use("/posicoes", posicaoRoutes);

app.use((error, req, res, next) => {
  res.status(error.status || 500).json({ mensagem: error.message });
});

describe("Testes do módulo Posição", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Deve listar todas as posições", async () => {
    const posicoes = [{ id: POS_ID, nome: "Atacante" }];
    posicaoServiceMock.getAll.mockResolvedValue(posicoes);

    const response = await request(app).get("/posicoes");
    expect(response.status).toBe(200);
    expect(response.body).toEqual(posicoes);
  });

  test("Deve buscar uma posição pelo ID", async () => {
    const posicao = { id: POS_ID, nome: "Atacante" };
    posicaoServiceMock.getById.mockResolvedValue(posicao);

    const response = await request(app).get(`/posicoes/${POS_ID}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual(posicao);
  });

  test("Deve cadastrar uma nova posição", async () => {
    const novaPosicao = { nome: "Atacante" };
    const posicaoCriada = { id: POS_ID, ...novaPosicao };
    posicaoServiceMock.create.mockResolvedValue(posicaoCriada);

    const response = await request(app).post("/posicoes").send(novaPosicao);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      mensagem: "Posição cadastrada com sucesso!",
      posicao: posicaoCriada
    });
  });

  test("Deve atualizar uma posição existente", async () => {
    const dadosAtualizados = { nome: "Ponta-direita" };
    const posicaoAtualizada = { id: POS_ID, ...dadosAtualizados };
    posicaoServiceMock.update.mockResolvedValue(posicaoAtualizada);

    const response = await request(app).put(`/posicoes/${POS_ID}`).send(dadosAtualizados);
    expect(response.status).toBe(200);
    expect(posicaoServiceMock.update).toHaveBeenCalledWith(POS_ID, dadosAtualizados);
  });

  test("Deve excluir uma posição existente", async () => {
    posicaoServiceMock.delete.mockResolvedValue(undefined);

    const response = await request(app).delete(`/posicoes/${POS_ID}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensagem: "Posição excluída com sucesso!" });
  });

});
