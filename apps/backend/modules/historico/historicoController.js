const historicoService = require('./historicoService');

class HistoricoController {

    async listar(req, res) {

        try {

            const dados = await historicoService.listarHistorico();

            res.json(dados);

        } catch (error) {

            res.status(500).json({
                erro: 'Não foi possível consultar o histórico.'
            });

        }
    }
}

module.exports = new HistoricoController();
