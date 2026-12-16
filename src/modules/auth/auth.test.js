import { jest, describe, test, expect, beforeEach } from "@jest/globals";
import express from "express";
import request from "supertest";

const USER_ID = "11111111-1111-4111-8111-111111111111";

const authServiceMock = {
  register: jest.fn(),
  login: jest.fn(),
  me: jest.fn(),
  verificarToken: jest.fn()
};

jest.unstable_mockModule("./auth.service.js", () => ({
  default: authServiceMock
}));

const { default: authRoutes } = await import("./auth.routes.js");

const app = express();
app.use(express.json());
app.use("/auth", authRoutes);

app.use((error, req, res, next) => {
  res.status(error.status || 500).json({
    mensagem: error.message
  });
});

describe("Testes das rotas de Auth", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("Deve registrar um usuário com dados válidos", async () => {
    const dados = {
      nome: "João",
      email: "joao@email.com",
      senha: "senhaSegura123"
    };

    const resultado = {
      usuario: { id: USER_ID, nome: "João", email: "joao@email.com" },
      token: "token-jwt"
    };

    authServiceMock.register.mockResolvedValue(resultado);

    const response = await request(app)
      .post("/auth/register")
      .send(dados);

    expect(response.status).toBe(201);
    expect(response.body).toEqual(resultado);
    expect(authServiceMock.register).toHaveBeenCalledWith(dados);
  });

  test("Deve rejeitar registro com senha curta (400)", async () => {
    const response = await request(app)
      .post("/auth/register")
      .send({ nome: "João", email: "joao@email.com", senha: "123" });

    expect(response.status).toBe(400);
    expect(authServiceMock.register).not.toHaveBeenCalled();
  });

  test("Deve realizar login de um usuário", async () => {
    const dados = {
      email: "joao@email.com",
      senha: "senhaSegura123"
    };

    const resultado = {
      token: "token-ficticio",
      usuario: { id: USER_ID, email: "joao@email.com" }
    };

    authServiceMock.login.mockResolvedValue(resultado);

    const response = await request(app)
      .post("/auth/login")
      .send(dados);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(resultado);
    expect(authServiceMock.login).toHaveBeenCalledWith(dados);
  });

  test("Deve bloquear GET /auth/me sem token (401)", async () => {
    const response = await request(app).get("/auth/me");

    expect(response.status).toBe(401);
    expect(authServiceMock.me).not.toHaveBeenCalled();
  });

  test("Deve retornar os dados do usuário autenticado em GET /auth/me", async () => {
    const usuario = {
      id: USER_ID,
      nome: "João",
      email: "joao@email.com"
    };

    authServiceMock.verificarToken.mockReturnValue({ sub: USER_ID });
    authServiceMock.me.mockResolvedValue(usuario);

    const response = await request(app)
      .get("/auth/me")
      .set("Authorization", "Bearer token-valido");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ usuario });
    expect(authServiceMock.me).toHaveBeenCalledWith(USER_ID);
  });

});
