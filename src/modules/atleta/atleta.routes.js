import { Router } from "express";

import atletaController from "./atleta.controller.js";
import { autenticar, validarUuidParam } from "../../shared/auth.middleware.js";

const router = Router();

// Listar todos os atletas
router.get("/", (req, res, next) =>
  atletaController.getAll(req, res, next)
);

// Buscar atletas de determinado time
router.get("/time/:timeId", validarUuidParam("timeId"), (req, res, next) =>
  atletaController.getByTime(req, res, next)
);

// Buscar atleta pelo ID
router.get("/:id", validarUuidParam("id"), (req, res, next) =>
  atletaController.getById(req, res, next)
);

// Cadastrar atleta
router.post("/", autenticar, (req, res, next) =>
  atletaController.create(req, res, next)
);

// Atualizar atleta
router.put("/:id", autenticar, validarUuidParam("id"), (req, res, next) =>
  atletaController.update(req, res, next)
);

// Excluir atleta
router.delete("/:id", autenticar, validarUuidParam("id"), (req, res, next) =>
  atletaController.delete(req, res, next)
);

export default router;
