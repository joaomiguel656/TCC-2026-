import { jest, describe, test, expect, beforeEach } from "@jest/globals";
import express from "express";
import request from "supertest";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const GIRO_ID = "88888888-8888-4888-8888-888888888888";
const ESC_ID = "77777777-7777-4777-8777-777777777777";
const TIME_ID = "33333333-3333-4333-8333-333333333333";

const giroServiceMock = {
  getAll: jest.fn(),
  getById: jest.fn(),
  getByEscalacao: jest.fn(),
  create: jest.fn()
};

jest.unstable_mockModule("./giro.service.js", () => ({
  default: giroServiceMock
}));

jest.unstable_mockModule("../../shared/auth.middleware.js", () => ({
  autenticar: (req, res, next) => {
    req.usuario = { id: USER_ID };
    next();
  },
  validarUuidParam: () => (req, res, next) => next()
}));

const { default: giroRoutes } = await import("./giro.routes.js");

const app = express();
app.use(express.json());
app.use("/giros", giroRoutes);

app.use((error, req, res, next) => {
  res.status(error.status || 500).json({ mensagem: error.message });
});

describe("Testes do módulo Giro", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Deve listar todos os giros", async () => {
    const giros = [{ id: GIRO_ID, escalacaoId: ESC_ID, timeId: TIME_ID, numero: 1, eRegiro: false }];
    giroServiceMock.getAll.mockResolvedValue(giros);

    const response = await request(app).get("/giros");
    expect(response.status).toBe(200);
    expect(response.body).toEqual(giros);
  });

  test("Deve buscar um giro pelo ID", async () => {
    const giro = { id: GIRO_ID, escalacaoId: ESC_ID, timeId: TIME_ID, numero: 1, eRegiro: false };
    giroServiceMock.getById.mockResolvedValue(giro);

    const response = await request(app).get(`/giros/${GIRO_ID}`);
    expect(response.status).toBe(200);
    expect(giroServiceMock.getById).toHaveBeenCalledWith(GIRO_ID, USER_ID);
  });

  test("Deve listar os giros de uma escalação", async () => {
    const giros = [{ id: GIRO_ID, escalacaoId: ESC_ID, timeId: TIME_ID, numero: 1, eRegiro: false }];
    giroServiceMock.getByEscalacao.mockResolvedValue(giros);

    const response = await request(app).get(`/giros/escalacao/${ESC_ID}`);
    expect(response.status).toBe(200);
    expect(giroServiceMock.getByEscalacao).toHaveBeenCalledWith(ESC_ID, USER_ID);
  });

  test("Deve registrar um novo giro", async () => {
    const novoGiro = { escalacaoId: ESC_ID, eRegiro: false };
    const giroCriado = {
      id: GIRO_ID,
      escalacaoId: ESC_ID,
      timeId: TIME_ID,
      numero: 1,
      eRegiro: false,
      time: { id: TIME_ID, nome: "Santos", ano: 1962 }
    };
    giroServiceMock.create.mockResolvedValue(giroCriado);

    const response = await request(app).post("/giros").send(novoGiro);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      mensagem: "Giro registrado com sucesso!",
      giro: giroCriado
    });
    expect(giroServiceMock.create).toHaveBeenCalledWith(novoGiro, USER_ID);
  });

});
