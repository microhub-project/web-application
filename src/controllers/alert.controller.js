import alertModel from "../models/alert.model.js";

async function listar(req, res) {
    // a empresa vem do token (verifyJWT), não do que o navegador manda
    const companyUUID = req.companyUUID;
    const responseBody = {
        message: ""
    };

    if (!companyUUID) {
        responseBody.message = "UUID da empresa inválido";
        return res.status(400).json(responseBody);
    }

    const filters = {
        data: req.query.data,
        instancia: req.query.instancia,
        componente: req.query.componente,
        severidade: req.query.severidade,
        status: req.query.status,
        resolvido_por: req.query.resolvido_por
    };

    try {
        const resultado = await alertModel.getAll(companyUUID, filters);

        return res.status(200).json({
            data: resultado
        });
    } catch (e) {
        console.error(e);
        responseBody.message = "Erro ao listar alertas";
        return res.status(500).json(responseBody);
    }
}

async function resolver(req, res) {
    const { uuid, resolvido_por } = req.body;
    const empresa_uuid = req.companyUUID;
    const responseBody = {
        message: ""
    };

    if (!uuid) {
        responseBody.message = "UUID do alerta inválido";
        return res.status(400).json(responseBody);
    }
    if (!resolvido_por) {
        responseBody.message = "Responsável pela resolução inválido";
        return res.status(400).json(responseBody);
    }
    if (!empresa_uuid) {
        responseBody.message = "UUID da empresa inválido";
        return res.status(400).json(responseBody);
    }

    try {
        const response = await alertModel.alterResolvidoPor(resolvido_por, empresa_uuid, uuid);

        // se nenhuma linha mudou, o alerta não existe, é de outra empresa ou já estava resolvido
        if (response.affectedRows !== 1) {
            responseBody.message = "Alerta não encontrado ou já resolvido";
            return res.status(404).json(responseBody);
        }

        responseBody.message = "Alerta resolvido com sucesso!";
        return res.status(200).json(responseBody);
    } catch (e) {
        console.error(e);
        responseBody.message = "Não foi possível atualizar o alerta. Tente novamente mais tarde";
        return res.status(500).json(responseBody);
    }
}

export default {
    listar,
    resolver
};