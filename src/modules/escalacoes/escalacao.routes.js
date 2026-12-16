import { Router } from "express";

import escalacaoController from "./escalacao.controller.js";
import { autenticar, validarUuidParam } from "../../shared/auth.middleware.js";

const router = Router();

router.use(autenticar);

// Listar escalações (do usuário autenticado)
router.get("/", (req, res, next) =>
  escalacaoController.getAll(req, res, next)
);

// Buscar escalações de um usuário
router.get("/usuario/:usuarioId", validarUuidParam("usuarioId"), (req, res, next) =>
  escalacaoController.getByUsuario(req, res, next)
);

// Finalizar escalação
router.patch("/:id/finalizar", validarUuidParam("id"), (req, res, next) =>
  escalacaoController.finalizar(req, res, next)
);

// Buscar detalhes completos de uma escalação (formação, atletas escalados e giro em aberto)
router.get("/:id/detalhes", validarUuidParam("id"), (req, res, next) =>
  escalacaoController.getDetalhes(req, res, next)
);

// Buscar escalação pelo ID
router.get("/:id", validarUuidParam("id"), (req, res, next) =>
  escalacaoController.getById(req, res, next)
);

// Criar escalação
router.post("/", (req, res, next) =>
  escalacaoController.create(req, res, next)
);

// Atualizar escalação
router.put("/:id", validarUuidParam("id"), (req, res, next) =>
  escalacaoController.update(req, res, next)
);

// Excluir escalação
router.delete("/:id", validarUuidParam("id"), (req, res, next) =>
  escalacaoController.delete(req, res, next)
);

export default router;
