import escalacaoService from "./escalacao.service.js";

class EscalacaoController {

  async getAll(req, res, next) {
    try {
      const escalacoes = req.usuario?.id
        ? await escalacaoService.getByUsuario(req.usuario.id)
        : await escalacaoService.getAll();

      return res.status(200).json(escalacoes);

    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const { id } = req.params;

      const escalacao = await escalacaoService.getById(id, req.usuario?.id);

      return res.status(200).json(escalacao);

    } catch (error) {
      next(error);
    }
  }

  async getDetalhes(req, res, next) {
    try {
      const { id } = req.params;

      const detalhes = await escalacaoService.getDetalhes(id, req.usuario?.id);

      return res.status(200).json(detalhes);

    } catch (error) {
      next(error);
    }
  }

  async getByUsuario(req, res, next) {
    try {
      const { usuarioId } = req.params;

      if (req.usuario?.id && req.usuario.id !== usuarioId) {
        return res.status(403).json({
          mensagem: "Você não tem permissão para ver as escalações de outro usuário."
        });
      }

      const escalacoes = await escalacaoService.getByUsuario(
        usuarioId
      );

      return res.status(200).json(escalacoes);

    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const body = req.body && typeof req.body === "object" ? { ...req.body } : req.body;

      if (req.usuario?.id && body && typeof body === "object" && !Array.isArray(body)) {
        if (body.usuarioId && body.usuarioId !== req.usuario.id) {
          return res.status(403).json({
            mensagem: "Não é permitido criar escalação para outro usuário."
          });
        }
        body.usuarioId = req.usuario.id;
      }

      const novaEscalacao = await escalacaoService.create(body);

      return res.status(201).json({
        mensagem: "Escalação criada com sucesso!",
        escalacao: novaEscalacao
      });

    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const { id } = req.params;

      const escalacaoAtualizada = await escalacaoService.update(
        id,
        req.body,
        req.usuario?.id
      );

      return res.status(200).json({
        mensagem: "Escalação atualizada com sucesso!",
        escalacao: escalacaoAtualizada
      });

    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      const { id } = req.params;

      await escalacaoService.delete(id, req.usuario?.id);

      return res.status(200).json({
        mensagem: "Escalação excluída com sucesso!"
      });

    } catch (error) {
      next(error);
    }
  }

  async finalizar(req, res, next) {
    try {
      const { id } = req.params;

      const escalacaoFinalizada = await escalacaoService.finalizar(
        id,
        req.usuario?.id
      );

      return res.status(200).json({
        mensagem: "Escalação finalizada com sucesso!",
        escalacao: escalacaoFinalizada
      });

    } catch (error) {
      next(error);
    }
  }
}

export default new EscalacaoController();
