import { z } from "zod";

const registerSchema = z.object({
  nome: z
    .string({ required_error: "O nome é obrigatório" })
    .trim()
    .min(2, "O nome deve ter ao menos 2 caracteres")
    .max(100, "O nome deve ter no máximo 100 caracteres"),
  email: z
    .string({ required_error: "O e-mail é obrigatório" })
    .trim()
    .toLowerCase()
    .email("E-mail inválido")
    .max(255, "E-mail muito longo"),
  senha: z
    .string({ required_error: "A senha é obrigatória" })
    .min(8, "A senha deve ter ao menos 8 caracteres")
    .max(72, "A senha deve ter no máximo 72 caracteres"),
});

const loginSchema = z.object({
  email: z
    .string({ required_error: "O e-mail é obrigatório" })
    .trim()
    .toLowerCase()
    .email("E-mail inválido"),
  senha: z
    .string({ required_error: "Informe a senha" })
    .min(1, "Informe a senha"),
});

export default { registerSchema, loginSchema };