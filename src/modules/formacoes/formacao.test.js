import { jest, describe, test, expect, beforeEach } from "@jest/globals";
import express from "express";
import request from "supertest";

const FORM_ID = "66666666-6666-4666-8666-666666666666";
const POS_ID = "55555555-5555-4555-8555-555555555555";

const formacaoServiceMock = {
  getAll: jest.fn(),
  getById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn()
};

jest.unstable_mockModule("./formacao.service.js", () => ({
  default: formacaoServiceMock
}));

jest.unstable_mockModule("../../shared/auth.middleware.js", () => ({
  autenticar: (req, res, next) => {
    req.usuario = { id: "11111111-1111-4111-8111-111111111111" };
    next();
  },
  validarUuidParam: () => (req, res, next) => next()
}));

const { default: formacaoRoutes } = await import("./formacao.routes.js");

const app = express();
app.use(express.json());
app.use("/formacoes", formacaoRoutes);

app.use((error, req, res, next) => {
  res.status(error.status || 500).json({ mensagem: error.message });
});

describe("Testes do módulo Formação", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Deve listar todas as formações", async () => {
    const formacoes = [{ id: FORM_ID, nome: "4-3-3", posicoes: [] }];
    formacaoServiceMock.getAll.mockResolvedValue(formacoes);

    const response = await request(app).get("/formacoes");
    expect(response.status).toBe(200);
    expect(response.body).toEqual(formacoes);
  });

  test("Deve buscar uma formação pelo ID", async () => {
    const formacao = { id: FORM_ID, nome: "4-3-3", posicoes: [] };
    formacaoServiceMock.getById.mockResolvedValue(formacao);

    const response = await request(app).get(`/formacoes/${FORM_ID}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual(formacao);
  });

  test("Deve cadastrar uma nova formação", async () => {
    const novaFormacao = {
      nome: "4-3-3",
      posicoes: [{ posicaoId: POS_ID, quantidade: 1 }]
    };
    const formacaoCriada = { id: FORM_ID, ...novaFormacao };
    formacaoServiceMock.create.mockResolvedValue(formacaoCriada);

    const response = await request(app).post("/formacoes").send(novaFormacao);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      mensagem: "Formação cadastrada com sucesso!",
      formacao: formacaoCriada
    });
  });

  test("Deve atualizar uma formação", async () => {
    const dadosAtualizados = { nome: "4-2-3-1" };
    const formacaoAtualizada = { id: FORM_ID, ...dadosAtualizados };
    formacaoServiceMock.update.mockResolvedValue(formacaoAtualizada);

    const response = await request(app).put(`/formacoes/${FORM_ID}`).send(dadosAtualizados);
    expect(response.status).toBe(200);
    expect(formacaoServiceMock.update).toHaveBeenCalledWith(FORM_ID, dadosAtualizados);
  });

  test("Deve excluir uma formação", async () => {
    formacaoServiceMock.delete.mockResolvedValue(undefined);

    const response = await request(app).delete(`/formacoes/${FORM_ID}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensagem: "Formação excluída com sucesso!" });
  });

});
