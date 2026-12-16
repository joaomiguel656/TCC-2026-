import { Router } from "express";

import campeonatoController from "./campeonato.controller.js";
import { autenticar, validarUuidParam } from "../../shared/auth.middleware.js";

const router = Router();

router.use(autenticar);

// Listar todos os campeonatos
router.get("/", (req, res, next) =>
  campeonatoController.getAll(req, res, next)
);

// Iniciar (ou recuperar) mata-mata solo contra times históricos
router.post("/solo", (req, res, next) =>
  campeonatoController.criarSolo(req, res, next)
);

// Buscar chaveamento vinculado a uma escalação
router.get(
  "/escalacao/:escalacaoId",
  validarUuidParam("escalacaoId"),
  (req, res, next) =>
    campeonatoController.getPorEscalacao(req, res, next)
);

// Listar participantes de um campeonato
router.get(
  "/:campeonatoId/participantes",
  validarUuidParam("campeonatoId"),
  (req, res, next) =>
    campeonatoController.getParticipantes(req, res, next)
);

// Buscar campeonato pelo ID
router.get("/:id", validarUuidParam("id"), (req, res, next) =>
  campeonatoController.getById(req, res, next)
);

// Criar campeonato (PvP)
router.post("/", (req, res, next) =>
  campeonatoController.create(req, res, next)
);

// Inscrever participante (PvP)
router.post("/participantes", (req, res, next) =>
  campeonatoController.adicionarParticipante(req, res, next)
);

// Atualizar campeonato
router.put("/:id", validarUuidParam("id"), (req, res, next) =>
  campeonatoController.update(req, res, next)
);

// Remover participante
router.delete(
  "/participantes/:id",
  validarUuidParam("id"),
  (req, res, next) =>
    campeonatoController.removerParticipante(req, res, next)
);

// Excluir campeonato
router.delete("/:id", validarUuidParam("id"), (req, res, next) =>
  campeonatoController.delete(req, res, next)
);

export default router;
