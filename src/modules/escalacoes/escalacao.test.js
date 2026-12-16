import { jest, describe, test, expect, beforeEach } from "@jest/globals";
import express from "express";
import request from "supertest";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_USER_ID = "22222222-2222-4222-8222-222222222222";
const ESC_ID = "77777777-7777-4777-8777-777777777777";
const FORM_ID = "66666666-6666-4666-8666-666666666666";

const escalacaoServiceMock = {
  getAll: jest.fn(),
  getById: jest.fn(),
  getDetalhes: jest.fn(),
  getByUsuario: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  finalizar: jest.fn()
};

jest.unstable_mockModule("./escalacao.service.js", () => ({
  default: escalacaoServiceMock
}));

jest.unstable_mockModule("../../shared/auth.middleware.js", () => ({
  autenticar: (req, res, next) => {
    req.usuario = { id: USER_ID };
    next();
  },
  validarUuidParam: () => (req, res, next) => next()
}));

const { default: escalacaoRoutes } = await import("./escalacao.routes.js");

const app = express();
app.use(express.json());
app.use("/escalacoes", escalacaoRoutes);

app.use((error, req, res, next) => {
  res.status(error.status || 500).json({ mensagem: error.message });
});

describe("Testes do módulo Escalação", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Deve listar as escalações do usuário autenticado", async () => {
    const escalacoes = [{ id: ESC_ID, usuarioId: USER_ID, formacaoId: FORM_ID, nome: "Meu time" }];
    escalacaoServiceMock.getByUsuario.mockResolvedValue(escalacoes);

    const response = await request(app).get("/escalacoes");
    expect(response.status).toBe(200);
    expect(response.body).toEqual(escalacoes);
    expect(escalacaoServiceMock.getByUsuario).toHaveBeenCalledWith(USER_ID);
  });

  test("Deve buscar uma escalação pelo ID", async () => {
    const escalacao = { id: ESC_ID, usuarioId: USER_ID, formacaoId: FORM_ID, nome: "Meu time" };
    escalacaoServiceMock.getById.mockResolvedValue(escalacao);

    const response = await request(app).get(`/escalacoes/${ESC_ID}`);
    expect(response.status).toBe(200);
    expect(escalacaoServiceMock.getById).toHaveBeenCalledWith(ESC_ID, USER_ID);
  });

  test("Deve retornar os detalhes completos de uma escalação", async () => {
    const detalhes = { id: ESC_ID, formacao: { id: FORM_ID }, atletas: [], giros: [] };
    escalacaoServiceMock.getDetalhes.mockResolvedValue(detalhes);

    const response = await request(app).get(`/escalacoes/${ESC_ID}/detalhes`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual(detalhes);
    expect(escalacaoServiceMock.getDetalhes).toHaveBeenCalledWith(ESC_ID, USER_ID);
  });

  test("Deve impedir listar escalações de outro usuário (403)", async () => {
    const response = await request(app).get(`/escalacoes/usuario/${OTHER_USER_ID}`);
    expect(response.status).toBe(403);
    expect(escalacaoServiceMock.getByUsuario).not.toHaveBeenCalled();
  });

  test("Deve criar uma nova escalação", async () => {
    const novaEscalacao = { usuarioId: USER_ID, formacaoId: FORM_ID, nome: "Meu time principal" };
    const escalacaoCriada = { id: ESC_ID, ...novaEscalacao, status: "EM_ANDAMENTO" };
    escalacaoServiceMock.create.mockResolvedValue(escalacaoCriada);

    const response = await request(app).post("/escalacoes").send(novaEscalacao);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      mensagem: "Escalação criada com sucesso!",
      escalacao: escalacaoCriada
    });
    expect(escalacaoServiceMock.create).toHaveBeenCalledWith(novaEscalacao);
  });

  test("Deve atualizar uma escalação existente", async () => {
    const dadosAtualizados = { nome: "Meu time atualizado" };
    const escalacaoAtualizada = { id: ESC_ID, usuarioId: USER_ID, ...dadosAtualizados };
    escalacaoServiceMock.update.mockResolvedValue(escalacaoAtualizada);

    const response = await request(app).put(`/escalacoes/${ESC_ID}`).send(dadosAtualizados);
    expect(response.status).toBe(200);
    expect(escalacaoServiceMock.update).toHaveBeenCalledWith(ESC_ID, dadosAtualizados, USER_ID);
  });

  test("Deve finalizar uma escalação", async () => {
    const escalacaoFinalizada = { id: ESC_ID, usuarioId: USER_ID, status: "FINALIZADA" };
    escalacaoServiceMock.finalizar.mockResolvedValue(escalacaoFinalizada);

    const response = await request(app).patch(`/escalacoes/${ESC_ID}/finalizar`);
    expect(response.status).toBe(200);
    expect(escalacaoServiceMock.finalizar).toHaveBeenCalledWith(ESC_ID, USER_ID);
  });

  test("Deve excluir uma escalação existente", async () => {
    escalacaoServiceMock.delete.mockResolvedValue(undefined);

    const response = await request(app).delete(`/escalacoes/${ESC_ID}`);
    expect(response.status).toBe(200);
    expect(escalacaoServiceMock.delete).toHaveBeenCalledWith(ESC_ID, USER_ID);
  });

});
