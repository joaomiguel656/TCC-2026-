import { Router } from "express";

import posicaoController from "./posicao.controller.js";
import { autenticar, validarUuidParam } from "../../shared/auth.middleware.js";

const router = Router();

// Listar todas as posições
router.get("/", (req, res, next) =>
  posicaoController.getAll(req, res, next)
);

// Buscar posição pelo ID
router.get("/:id", validarUuidParam("id"), (req, res, next) =>
  posicaoController.getById(req, res, next)
);

// Cadastrar posição
router.post("/", autenticar, (req, res, next) =>
  posicaoController.create(req, res, next)
);

// Atualizar posição
router.put("/:id", autenticar, validarUuidParam("id"), (req, res, next) =>
  posicaoController.update(req, res, next)
);

// Excluir posição
router.delete("/:id", autenticar, validarUuidParam("id"), (req, res, next) =>
  posicaoController.delete(req, res, next)
);

export default router;
