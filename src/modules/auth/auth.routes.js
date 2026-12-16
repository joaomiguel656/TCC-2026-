import { Router } from "express";

import controller from "./auth.controller.js";
import { autenticar } from "../../shared/auth.middleware.js";

const router = Router();

// Registrar usuário
router.post("/register", controller.register);

// Realizar login
router.post("/login", controller.login);

// Retornar dados do usuário autenticado
router.get("/me", autenticar, controller.me);

export default router;
