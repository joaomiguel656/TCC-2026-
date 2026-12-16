import { Router } from "express";
import timeController from "./time.controller.js";
import { autenticar, validarUuidParam } from "../../shared/auth.middleware.js";

const router = Router();

// Listar todos os times
router.get("/", (req, res, next) =>
  timeController.getAll(req, res, next)
);

// Buscar time pelo ID
router.get("/:id", validarUuidParam("id"), (req, res, next) =>
  timeController.getById(req, res, next)
);

// Cadastrar novo time
router.post("/", autenticar, (req, res, next) =>
  timeController.create(req, res, next)
);

// Atualizar time
router.put("/:id", autenticar, validarUuidParam("id"), (req, res, next) =>
  timeController.update(req, res, next)
);

// Excluir time
router.delete("/:id", autenticar, validarUuidParam("id"), (req, res, next) =>
  timeController.delete(req, res, next)
);

export default router;
