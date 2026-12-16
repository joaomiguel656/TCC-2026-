import { Router } from "express";

import partidaController from "./partida.controller.js";
import { autenticar, validarUuidParam } from "../../shared/auth.middleware.js";

const router = Router();

router.use(autenticar);

// Listar todas as partidas
router.get("/", (req, res, next) =>
  partidaController.getAll(req, res, next)
);

// Buscar chaveamento completo (participantes + força + partidas + campeão) de um campeonato
router.get(
  "/campeonato/:campeonatoId",
  validarUuidParam("campeonatoId"),
  (req, res, next) =>
    partidaController.getChaveamento(req, res, next)
);

// Gerar chaveamento inicial do mata-mata (PvP ou Solo)
router.post(
  "/campeonato/:campeonatoId/gerar",
  validarUuidParam("campeonatoId"),
  (req, res, next) =>
    partidaController.gerarChaveamento(req, res, next)
);

// Simular a rodada atual do mata-mata e avançar vencedores
router.post(
  "/campeonato/:campeonatoId/simular-rodada",
  validarUuidParam("campeonatoId"),
  (req, res, next) =>
    partidaController.simularRodada(req, res, next)
);

// Simular todas as rodadas restantes do mata-mata
router.post(
  "/campeonato/:campeonatoId/simular-tudo",
  validarUuidParam("campeonatoId"),
  (req, res, next) =>
    partidaController.simularTudo(req, res, next)
);

// Buscar partida pelo ID
router.get("/:id", validarUuidParam("id"), (req, res, next) =>
  partidaController.getById(req, res, next)
);

export default router;
