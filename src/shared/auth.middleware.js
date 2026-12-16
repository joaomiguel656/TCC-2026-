import authService from "../modules/auth/auth.service.js";
import { NaoAutorizadoError } from "./errors.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(valor) {
  return typeof valor === "string" && UUID_REGEX.test(valor);
}

export function autenticar(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || typeof authHeader !== "string") {
      throw new NaoAutorizadoError("Token de autenticação não informado.");
    }

    const [scheme, token] = authHeader.trim().split(/\s+/);

    if (scheme !== "Bearer" || !token) {
      throw new NaoAutorizadoError("Formato de token inválido. Use Bearer <token>.");
    }

    const payload = authService.verificarToken(token);

    if (!payload?.sub) {
      throw new NaoAutorizadoError("Token inválido.");
    }

    req.usuario = { id: String(payload.sub) };
    return next();
  } catch (error) {
    return next(error);
  }
}

export function validarUuidParam(...nomes) {
  return (req, res, next) => {
    for (const nome of nomes) {
      const valor = req.params[nome];
      if (valor !== undefined && !isValidUuid(valor)) {
        return res.status(400).json({
          mensagem: `Parâmetro '${nome}' não é um UUID válido.`
        });
      }
    }
    return next();
  };
}
