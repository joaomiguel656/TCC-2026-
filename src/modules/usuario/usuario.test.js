import { jest, describe, test, expect, beforeEach } from "@jest/globals";
import express from "express";
import request from "supertest";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";

const usuarioServiceMock = {
  getAll: jest.fn(),
  getById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn()
};

jest.unstable_mockModule("./usuario.service.js", () => ({
  default: usuarioServiceMock
}));

jest.unstable_mockModule("../../shared/auth.middleware.js", () => ({
  autenticar: (req, res, next) => {
    req.usuario = { id: USER_ID };
    next();
  },
  validarUuidParam: () => (req, res, next) => next()
}));

const { default: usuarioRoutes } = await import("./usuario.routes.js");

const app = express();
app.use(express.json());
app.use("/usuarios", usuarioRoutes);

app.use((error, req, res, next) => {
  res.status(error.status || 500).json({
    mensagem: error.message
  });
});

describe("Testes do módulo Usuário", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Deve listar todos os usuários", async () => {
    const usuarios = [
      { id: USER_ID, nome: "João", email: "joao@email.com" },
      { id: OTHER_ID, nome: "Pedro", email: "pedro@email.com" }
    ];

    usuarioServiceMock.getAll.mockResolvedValue(usuarios);

    const response = await request(app).get("/usuarios");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(usuarios);
  });

  test("Deve buscar um usuário pelo ID", async () => {
    const usuario = { id: USER_ID, nome: "João", email: "joao@email.com" };
    usuarioServiceMock.getById.mockResolvedValue(usuario);

    const response = await request(app).get(`/usuarios/${USER_ID}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(usuario);
    expect(usuarioServiceMock.getById).toHaveBeenCalledWith(USER_ID);
  });

  test("Deve cadastrar um novo usuário", async () => {
    const novoUsuario = { nome: "João", email: "joao@email.com", senha: "senhaSegura123" };
    const usuarioCriado = { id: USER_ID, nome: "João", email: "joao@email.com" };
    usuarioServiceMock.create.mockResolvedValue(usuarioCriado);

    const response = await request(app).post("/usuarios").send(novoUsuario);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      mensagem: "Usuário cadastrado com sucesso!",
      usuario: usuarioCriado
    });
  });

  test("Deve atualizar o próprio usuário", async () => {
    const dadosAtualizados = { nome: "João Atualizado" };
    const usuarioAtualizado = { id: USER_ID, nome: "João Atualizado", email: "joao@email.com" };
    usuarioServiceMock.update.mockResolvedValue(usuarioAtualizado);

    const response = await request(app)
      .put(`/usuarios/${USER_ID}`)
      .send(dadosAtualizados);

    expect(response.status).toBe(200);
    expect(usuarioServiceMock.update).toHaveBeenCalledWith(USER_ID, dadosAtualizados);
  });

  test("Deve impedir atualizar outro usuário (403)", async () => {
    const response = await request(app)
      .put(`/usuarios/${OTHER_ID}`)
      .send({ nome: "Hack" });

    expect(response.status).toBe(403);
    expect(usuarioServiceMock.update).not.toHaveBeenCalled();
  });

  test("Deve excluir o próprio usuário", async () => {
    usuarioServiceMock.delete.mockResolvedValue(undefined);

    const response = await request(app).delete(`/usuarios/${USER_ID}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ mensagem: "Usuário excluído com sucesso!" });
    expect(usuarioServiceMock.delete).toHaveBeenCalledWith(USER_ID);
  });

});
