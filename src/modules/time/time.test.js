import { jest, describe, test, expect, beforeEach } from "@jest/globals";
import express from "express";
import request from "supertest";

const TIME_ID = "33333333-3333-4333-8333-333333333333";

const timeServiceMock = {
  getAll: jest.fn(),
  getById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn()
};

jest.unstable_mockModule("./time.service.js", () => ({
  default: timeServiceMock
}));

jest.unstable_mockModule("../../shared/auth.middleware.js", () => ({
  autenticar: (req, res, next) => {
    req.usuario = { id: "11111111-1111-4111-8111-111111111111" };
    next();
  },
  validarUuidParam: () => (req, res, next) => next()
}));

const { default: timeRoutes } = await import("./time.routes.js");

const app = express();
app.use(express.json());
app.use("/times", timeRoutes);

app.use((error, req, res, next) => {
  res.status(error.status || 500).json({ mensagem: error.message });
});

describe("Testes do módulo Time", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Deve listar todos os times", async () => {
    const times = [{ id: TIME_ID, nome: "Palmeiras", ano: 1999 }];
    timeServiceMock.getAll.mockResolvedValue(times);

    const response = await request(app).get("/times");
    expect(response.status).toBe(200);
    expect(response.body).toEqual(times);
  });

  test("Deve buscar um time pelo ID", async () => {
    const time = { id: TIME_ID, nome: "Palmeiras", ano: 1999 };
    timeServiceMock.getById.mockResolvedValue(time);

    const response = await request(app).get(`/times/${TIME_ID}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual(time);
  });

  test("Deve cadastrar um novo time", async () => {
    const novoTime = { nome: "Palmeiras", ano: 1999 };
    const timeCriado = { id: TIME_ID, ...novoTime };
    timeServiceMock.create.mockResolvedValue(timeCriado);

    const response = await request(app).post("/times").send(novoTime);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      mensagem: "Time cadastrado com sucesso!",
      time: timeCriado
    });
  });

  test("Deve atualizar um time existente", async () => {
    const dadosAtualizados = { nome: "Palmeiras", ano: 2020 };
    const timeAtualizado = { id: TIME_ID, ...dadosAtualizados };
    timeServiceMock.update.mockResolvedValue(timeAtualizado);

    const response = await request(app).put(`/times/${TIME_ID}`).send(dadosAtualizados);
    expect(response.status).toBe(200);
    expect(timeServiceMock.update).toHaveBeenCalledWith(TIME_ID, dadosAtualizados);
  });

  test("Deve excluir um time existente", async () => {
    timeServiceMock.delete.mockResolvedValue(undefined);

    const response = await request(app).delete(`/times/${TIME_ID}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensagem: "Time excluído com sucesso!" });
  });

});
