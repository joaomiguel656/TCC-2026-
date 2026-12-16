import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import env from "../../config/env.js";
import {
  AppError,
  ConflitoError,
  NaoAutorizadoError,
  NaoEncontradoError
} from "../../shared/errors.js";
import repository from "./auth.repository.js";

function gerarToken(usuario) {
  return jwt.sign({ sub: String(usuario.id) }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function normalizarUsuario(registro) {
  if (!registro) return null;
  const { senha_hash, senhaHash, criado_em, ...resto } = registro;
  return {
    ...resto,
    ...(criado_em !== undefined ? { criadoEm: criado_em } : {}),
  };
}

async function register(dados) {
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
    throw new AppError("Dados de cadastro inválidos.", 400);
  }

  const nome = typeof dados.nome === "string" ? dados.nome.trim() : "";
  const email = typeof dados.email === "string" ? dados.email.trim().toLowerCase() : "";
  const senha = typeof dados.senha === "string" ? dados.senha : "";

  if (nome.length < 2 || nome.length > 100) {
    throw new AppError("O nome deve ter entre 2 e 100 caracteres.", 400);
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError("E-mail inválido.", 400);
  }
  if (senha.length < 8 || senha.length > 72) {
    throw new AppError("A senha deve ter entre 8 e 72 caracteres.", 400);
  }

  const existente = await repository.buscarPorEmail(email);
  if (existente) {
    throw new ConflitoError("E-mail já cadastrado");
  }

  const senhaHash = await bcrypt.hash(senha, env.bcryptRounds);

  try {
    const criado = await repository.criar({ nome, email, senhaHash });
    const usuario = normalizarUsuario(criado);
    return { usuario, token: gerarToken(usuario) };
  } catch (err) {
    // 23505 = unique_violation (corrida entre dois cadastros simultâneos)
    if (err.code === "23505") {
      throw new ConflitoError("E-mail já cadastrado");
    }
    throw err;
  }
}

async function login(dados) {
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
    throw new AppError("Dados de login inválidos.", 400);
  }

  const email = typeof dados.email === "string" ? dados.email.trim().toLowerCase() : "";
  const senha = typeof dados.senha === "string" ? dados.senha : "";

  // Mesma mensagem para e-mail inexistente e senha errada: não revela quais e-mails existem
  const credenciaisInvalidas = new NaoAutorizadoError("E-mail ou senha inválidos");

  if (!email || !senha) {
    throw credenciaisInvalidas;
  }

  const registro = await repository.buscarPorEmail(email);

  if (!registro) {
    throw credenciaisInvalidas;
  }

  const hashSalvo = registro.senha_hash ?? registro.senhaHash;
  const senhaCorreta = hashSalvo ? await bcrypt.compare(senha, hashSalvo) : false;
  if (!senhaCorreta) {
    throw credenciaisInvalidas;
  }

  const usuario = normalizarUsuario(registro);
  return { usuario, token: gerarToken(usuario) };
}

async function me(usuarioId) {
  const usuario = await repository.buscarPorId(usuarioId);
  if (!usuario) {
    throw new NaoEncontradoError("Usuário não encontrado");
  }
  return normalizarUsuario(usuario);
}

function verificarToken(token) {
  try {
    return jwt.verify(token, env.jwtSecret);
  } catch {
    throw new NaoAutorizadoError("Token inválido ou expirado");
  }
}

export default { register, login, me, verificarToken };