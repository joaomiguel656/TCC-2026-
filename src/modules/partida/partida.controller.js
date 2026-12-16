import partidaService from "./partida.service.js";

class PartidaController {

  async getAll(req, res, next) {
    try {
      const partidas = await partidaService.getAll();
      return res.status(200).json(partidas);
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const partida = await partidaService.getById(id);
      return res.status(200).json(partida);
    } catch (error) {
      next(error);
    }
  }

  async getChaveamento(req, res, next) {
    try {
      const { campeonatoId } = req.params;
      const chaveamento = await partidaService.getChaveamento(campeonatoId);
      return res.status(200).json(chaveamento);
    } catch (error) {
      next(error);
    }
  }

  async gerarChaveamento(req, res, next) {
    try {
      const { campeonatoId } = req.params;
      const chaveamento = await partidaService.gerarChaveamento(campeonatoId);
      return res.status(201).json({
        mensagem: "Chaveamento gerado com sucesso!",
        ...chaveamento
      });
    } catch (error) {
      next(error);
    }
  }

  async simularRodada(req, res, next) {
    try {
      const { campeonatoId } = req.params;
      const chaveamento = await partidaService.simularRodada(campeonatoId);
      return res.status(200).json({
        mensagem: "Rodada simulada com sucesso!",
        ...chaveamento
      });
    } catch (error) {
      next(error);
    }
  }

  async simularTudo(req, res, next) {
    try {
      const { campeonatoId } = req.params;
      const chaveamento = await partidaService.simularTudo(campeonatoId);
      return res.status(200).json({
        mensagem: "Campeonato simulado com sucesso!",
        ...chaveamento
      });
    } catch (error) {
      next(error);
    }
  }

}

export default new PartidaController();
