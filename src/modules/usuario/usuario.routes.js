import { Router } from "express";

import usuarioController from "./usuario.controller.js";
import { autenticar, validarUuidParam } from "../../shared/auth.middleware.js";

const router = Router();

router.use(autenticar);

// Listar todos os usuários
router.get("/", (req, res, next) =>
  usuarioController.getAll(req, res, next)
);

// Buscar usuário pelo ID
router.get("/:id", validarUuidParam("id"), (req, res, next) =>
  usuarioController.getById(req, res, next)
);

// Cadastrar usuário
router.post("/", (req, res, next) =>
  usuarioController.create(req, res, next)
);

// Atualizar usuário (somente o próprio usuário)
router.put("/:id", validarUuidParam("id"), (req, res, next) =>
  usuarioController.update(req, res, next)
);

// Excluir usuário (somente o próprio usuário)
router.delete("/:id", validarUuidParam("id"), (req, res, next) =>
  usuarioController.delete(req, res, next)
);

export default router;
