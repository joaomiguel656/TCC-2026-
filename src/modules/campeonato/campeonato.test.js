import { jest, describe, test, expect, beforeEach } from "@jest/globals";
import express from "express";
import request from "supertest";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const CAMP_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ESC_ID = "77777777-7777-4777-8777-777777777777";
const PART_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const campeonatoServiceMock = {
  getAll: jest.fn(),
  getById: jest.fn(),
  getPorEscalacao: jest.fn(),
  getParticipantes: jest.fn(),
  criarSolo: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  adicionarParticipante: jest.fn(),
  removerParticipante: jest.fn(),
  delete: jest.fn()
};

jest.unstable_mockModule("./campeonato.service.js", () => ({
  default: campeonatoServiceMock
}));

jest.unstable_mockModule("../../shared/auth.middleware.js", () => ({
  autenticar: (req, res, next) => {
    req.usuario = { id: USER_ID };
    next();
  },
  validarUuidParam: () => (req, res, next) => next()
}));

const { default: campeonatoRoutes } =
  await import("./campeonato.routes.js");

const app = express();
app.use(express.json());
app.use("/campeonatos", campeonatoRoutes);

app.use((error, req, res, next) => {
  res.status(error.status || 500).json({ mensagem: error.message });
});

describe("Testes das rotas de Campeonato", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Deve listar todos os campeonatos", async () => {
    const campeonatos = [{ id: CAMP_ID, nome: "Campeonato Brasileiro", status: "AGUARDANDO" }];
    campeonatoServiceMock.getAll.mockResolvedValue(campeonatos);

    const response = await request(app).get("/campeonatos");
    expect(response.status).toBe(200);
    expect(response.body).toEqual(campeonatos);
  });

  test("Deve iniciar um mata-mata solo", async () => {
    const chaveamento = {
      campeonato: { id: CAMP_ID, status: "EM_ANDAMENTO" },
      participantes: [],
      partidas: [],
      rodadas: [],
      totalRodadas: 3,
      campeao: null
    };
    campeonatoServiceMock.criarSolo.mockResolvedValue(chaveamento);

    const response = await request(app)
      .post("/campeonatos/solo")
      .send({ escalacaoId: ESC_ID });

    expect(response.status).toBe(201);
    expect(campeonatoServiceMock.criarSolo).toHaveBeenCalledWith(
      { escalacaoId: ESC_ID },
      USER_ID
    );
  });

  test("Deve listar os participantes de um campeonato", async () => {
    const participantes = [{ participante: { id: PART_ID, campeonatoId: CAMP_ID, escalacaoId: ESC_ID } }];
    campeonatoServiceMock.getParticipantes.mockResolvedValue(participantes);

    const response = await request(app).get(`/campeonatos/${CAMP_ID}/participantes`);
    expect(response.status).toBe(200);
    expect(campeonatoServiceMock.getParticipantes).toHaveBeenCalledWith(CAMP_ID);
  });

  test("Deve buscar um campeonato pelo ID", async () => {
    const campeonato = { id: CAMP_ID, nome: "Campeonato Brasileiro" };
    campeonatoServiceMock.getById.mockResolvedValue(campeonato);

    const response = await request(app).get(`/campeonatos/${CAMP_ID}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual(campeonato);
  });

  test("Deve criar um campeonato PvP", async () => {
    const dados = { nome: "Campeonato Brasileiro" };
    const novoCampeonato = { id: CAMP_ID, ...dados, status: "AGUARDANDO" };
    campeonatoServiceMock.create.mockResolvedValue(novoCampeonato);

    const response = await request(app).post("/campeonatos").send(dados);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      mensagem: "Campeonato criado com sucesso!",
      campeonato: novoCampeonato
    });
  });

  test("Deve inscrever um participante no campeonato", async () => {
    const dados = { campeonatoId: CAMP_ID, escalacaoId: ESC_ID, usuarioId: USER_ID };
    const participante = { id: PART_ID, ...dados };
    campeonatoServiceMock.adicionarParticipante.mockResolvedValue(participante);

    const response = await request(app).post("/campeonatos/participantes").send(dados);
    expect(response.status).toBe(201);
    expect(campeonatoServiceMock.adicionarParticipante).toHaveBeenCalledWith(dados, USER_ID);
  });

  test("Deve atualizar um campeonato", async () => {
    const dados = { nome: "Campeonato Atualizado" };
    const campeonatoAtualizado = { id: CAMP_ID, ...dados };
    campeonatoServiceMock.update.mockResolvedValue(campeonatoAtualizado);

    const response = await request(app).put(`/campeonatos/${CAMP_ID}`).send(dados);
    expect(response.status).toBe(200);
    expect(campeonatoServiceMock.update).toHaveBeenCalledWith(CAMP_ID, dados);
  });

  test("Deve remover um participante do campeonato", async () => {
    campeonatoServiceMock.removerParticipante.mockResolvedValue(undefined);

    const response = await request(app).delete(`/campeonatos/participantes/${PART_ID}`);
    expect(response.status).toBe(200);
    expect(campeonatoServiceMock.removerParticipante).toHaveBeenCalledWith(PART_ID, USER_ID);
  });

  test("Deve excluir um campeonato", async () => {
    campeonatoServiceMock.delete.mockResolvedValue(undefined);

    const response = await request(app).delete(`/campeonatos/${CAMP_ID}`);
    expect(response.status).toBe(200);
    expect(campeonatoServiceMock.delete).toHaveBeenCalledWith(CAMP_ID);
  });

});
