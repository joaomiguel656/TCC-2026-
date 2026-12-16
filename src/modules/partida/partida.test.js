import { jest, describe, test, expect, beforeEach } from "@jest/globals";
import express from "express";
import request from "supertest";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const CAMP_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const PARTIDA_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

const partidaServiceMock = {
  getAll: jest.fn(),
  getById: jest.fn(),
  getChaveamento: jest.fn(),
  gerarChaveamento: jest.fn(),
  simularRodada: jest.fn(),
  simularTudo: jest.fn()
};

jest.unstable_mockModule("./partida.service.js", () => ({
  default: partidaServiceMock
}));

jest.unstable_mockModule("../../shared/auth.middleware.js", () => ({
  autenticar: (req, res, next) => {
    req.usuario = { id: USER_ID };
    next();
  },
  validarUuidParam: () => (req, res, next) => next()
}));

const { default: partidaRoutes } = await import("./partida.routes.js");

const app = express();
app.use(express.json());
app.use("/partidas", partidaRoutes);

app.use((error, req, res, next) => {
  res.status(error.status || 500).json({ mensagem: error.message });
});

describe("Testes das rotas de Partida e Mata-mata", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Deve listar todas as partidas", async () => {
    const partidas = [{ id: PARTIDA_ID, campeonatoId: CAMP_ID, rodada: 1, status: "AGUARDANDO" }];
    partidaServiceMock.getAll.mockResolvedValue(partidas);

    const response = await request(app).get("/partidas");
    expect(response.status).toBe(200);
    expect(response.body).toEqual(partidas);
  });

  test("Deve buscar uma partida pelo ID", async () => {
    const partida = { id: PARTIDA_ID, campeonatoId: CAMP_ID, rodada: 1 };
    partidaServiceMock.getById.mockResolvedValue(partida);

    const response = await request(app).get(`/partidas/${PARTIDA_ID}`);
    expect(response.status).toBe(200);
    expect(partidaServiceMock.getById).toHaveBeenCalledWith(PARTIDA_ID);
  });

  test("Deve retornar o chaveamento completo de um campeonato", async () => {
    const chaveamento = {
      campeonato: { id: CAMP_ID, status: "EM_ANDAMENTO" },
      participantes: [],
      partidas: [],
      rodadas: [],
      totalRodadas: 2,
      campeao: null
    };
    partidaServiceMock.getChaveamento.mockResolvedValue(chaveamento);

    const response = await request(app).get(`/partidas/campeonato/${CAMP_ID}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual(chaveamento);
  });

  test("Deve gerar o chaveamento de um campeonato", async () => {
    const chaveamento = {
      campeonato: { id: CAMP_ID, status: "EM_ANDAMENTO" },
      participantes: [],
      partidas: [],
      rodadas: [],
      totalRodadas: 2,
      campeao: null
    };
    partidaServiceMock.gerarChaveamento.mockResolvedValue(chaveamento);

    const response = await request(app).post(`/partidas/campeonato/${CAMP_ID}/gerar`);
    expect(response.status).toBe(201);
    expect(partidaServiceMock.gerarChaveamento).toHaveBeenCalledWith(CAMP_ID);
  });

  test("Deve simular uma rodada do campeonato", async () => {
    const chaveamento = {
      campeonato: { id: CAMP_ID, status: "FINALIZADO" },
      participantes: [],
      partidas: [],
      rodadas: [],
      totalRodadas: 1,
      campeao: { id: "p1", nome: "Meu time" }
    };
    partidaServiceMock.simularRodada.mockResolvedValue(chaveamento);

    const response = await request(app).post(`/partidas/campeonato/${CAMP_ID}/simular-rodada`);
    expect(response.status).toBe(200);
    expect(partidaServiceMock.simularRodada).toHaveBeenCalledWith(CAMP_ID);
  });

});
