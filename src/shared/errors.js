export class AppError extends Error {
  constructor(mensagem, status = 500) {
    super(mensagem);
    this.name = this.constructor.name;
    this.status = status;
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export class ConflitoError extends AppError {
  constructor(mensagem = 'Conflito com o estado atual do recurso') {
    super(mensagem, 409);
  }
}

export class NaoAutorizadoError extends AppError {
  constructor(mensagem = 'Não autorizado') {
    super(mensagem, 401);
  }
}

export class NaoEncontradoError extends AppError {
  constructor(mensagem = 'Recurso não encontrado') {
    super(mensagem, 404);
  }
}