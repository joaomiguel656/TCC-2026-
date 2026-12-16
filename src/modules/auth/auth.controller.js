import service from "./auth.service.js";
import schemas from "./auth.schema.js";

function validar(schema, body) {
  const resultado = schema.safeParse(body);
  if (!resultado.success) {
    const primeiraMensagem =
      resultado.error.issues?.[0]?.message || "Dados inválidos.";
    throw Object.assign(new Error(primeiraMensagem), { status: 400 });
  }
  return resultado.data;
}

async function register(req, res, next) {
  try {
    const dados = validar(schemas.registerSchema, req.body);
    const resultado = await service.register(dados);

    return res.status(201).json(resultado);
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const dados = validar(schemas.loginSchema, req.body);
    const resultado = await service.login(dados);

    return res.status(200).json(resultado);
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    const usuario = await service.me(req.usuario.id);

    return res.status(200).json({ usuario });
  } catch (err) {
    next(err);
  }
}

export default { register, login, me };
