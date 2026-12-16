import { Router } from "express";

import escalacaoAtletaController from "./escalacaoAtleta.controller.js";
import { autenticar, validarUuidParam } from "../../shared/auth.middleware.js";

const router = Router();

router.use(autenticar);

// Listar todos os registros
router.get("/", (req, res, next) =>
  escalacaoAtletaController.getAll(req, res, next)
);

// Listar atletas de uma escalação
router.get(
  "/escalacao/:escalacaoId",
  validarUuidParam("escalacaoId"),
  (req, res, next) =>
    escalacaoAtletaController.getByEscalacao(req, res, next)
);

// Buscar registro pelo ID
router.get("/:id", validarUuidParam("id"), (req, res, next) =>
  escalacaoAtletaController.getById(req, res, next)
);

// Adicionar atleta à escalação
router.post("/", (req, res, next) =>
  escalacaoAtletaController.create(req, res, next)
);

export default router;