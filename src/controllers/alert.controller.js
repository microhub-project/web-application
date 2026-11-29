import alertModel from "../models/alert.model.js";

function formatarResumo(resumo) {
    const criticosAtivos = Number(resumo?.criticos_ativos ?? 0);
    const atencaoAtivos = Number(resumo?.atencao_ativos ?? 0);

    return {
        ativos: criticosAtivos + atencaoAtivos,
        criticosAtivos,
        atencaoAtivos,
        resolvidosHoje: Number(resumo?.resolvidos_hoje ?? 0)
    };
}

async function listar(req, res) {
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
        const [resultado, resumo] = await Promise.all([
            alertModel.getAll(companyUUID, filters),
            alertModel.getResumoAlertas(companyUUID)
        ]);

        return res.status(200).json({
            data: {
                alerts: resultado.alerts,
                usuarios: resultado.usuarios,
                resumo: formatarResumo(resumo)
            }
        });
    } catch (e) {
        console.error(e);
        responseBody.message = "Erro ao listar alertas";
        return res.status(500).json(responseBody);
    }
}

async function resumo(req, res) {
    const empresa_uuid = req.companyUUID;
    const responseBody = {
        message: ""
    };

    if (!empresa_uuid) {
        responseBody.message = "UUID da empresa inválido";
        return res.status(400).json(responseBody);
    }

    try {
        const resultado = await alertModel.getResumoAlertas(empresa_uuid);

        return res.status(200).json({
            data: formatarResumo(resultado)
        });
    } catch (e) {
        console.error(e);
        responseBody.message = "Erro ao buscar resumo de alertas";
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
        const response = await alertModel.alterResponsavel(resolvido_por, empresa_uuid, uuid);

        if (response.affectedRows !== 1) {
            responseBody.message = "Alerta não encontrado ou já atribuido";
            return res.status(404).json(responseBody);
        }

        responseBody.message = "Alerta atribuido com sucesso!";
        return res.status(200).json(responseBody);
    } catch (e) {
        console.error(e);
        responseBody.message = "Não foi possível atualizar o alerta. Tente novamente mais tarde";
        return res.status(500).json(responseBody);
    }
}

async function concluir(req, res) {
    const { uuid } = req.body;
    const empresa_uuid = req.companyUUID;
    const responseBody = {
        message: ""
    };

    if (!uuid) {
        responseBody.message = "UUID do alerta inválido";
        return res.status(400).json(responseBody);
    }
    if (!empresa_uuid) {
        responseBody.message = "UUID da empresa inválido";
        return res.status(400).json(responseBody);
    }

    try {
        const response = await alertModel.concluirAlerta(empresa_uuid, uuid);

        if (response.affectedRows !== 1) {
            responseBody.message = "Alerta não encontrado ou não está em trabalho";
            return res.status(404).json(responseBody);
        }

        responseBody.message = "Alerta concluído com sucesso!";
        return res.status(200).json(responseBody);
    } catch (e) {
        console.error(e);
        responseBody.message = "Não foi possível concluir o alerta. Tente novamente mais tarde";
        return res.status(500).json(responseBody);
    }
}

async function ranking(req, res) {
    const empresa_uuid = req.companyUUID;
    const responseBody = {
        message: ""
    };

    if (!empresa_uuid) {
        responseBody.message = "UUID da empresa inválido";
        return res.status(400).json(responseBody);
    }

    try {
        const resultado = await alertModel.getRanking(empresa_uuid);

        return res.status(200).json({
            data: resultado.map(function (item) {
                return {
                    instancia: item.instancia,
                    total: Number(item.total),
                    criticos: Number(item.criticos),
                    atencao: Number(item.atencao)
                };
            })
        });
    } catch (e) {
        console.error(e);
        responseBody.message = "Erro ao buscar o ranking";
        return res.status(500).json(responseBody);
    }
}

export default {
    listar,
    resumo,
    resolver,
    concluir,
    ranking
};
