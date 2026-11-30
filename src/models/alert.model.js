import database from "../database/config.js";

async function getAll(empresa_uuid, filters = {}) {
  let query = `
    SELECT
      BIN_TO_UUID(a.uuid) AS uuid,
      a.prioridade,
      a.descricao,
      a.valor_detectado,
      a.status,
      a.criado_em,
      a.data_hora_resolvido,
      BIN_TO_UUID(a.responsavel) AS resolvido_por,
      COALESCE(i.nome, BIN_TO_UUID(i.uuid)) AS instancia,
      c.nome AS componente,
      itc.limite_maximo,
      itc.limite_minimo
    FROM alerta a
    JOIN instancia_tem_componente itc
      ON a.instancia_tem_componente_componente_uuid = itc.componente_uuid
     AND a.instancia_tem_componente_instancia_uuid = itc.instancia_uuid
    JOIN instancia i ON i.uuid = itc.instancia_uuid
    JOIN microsservico m ON m.uuid = i.microsservico_uuid
    JOIN componente c ON c.uuid = itc.componente_uuid
    WHERE m.empresa_uuid = UUID_TO_BIN(?)
      AND i.deletado_em IS NULL
      AND a.prioridade IN (1, 2)`;

  const params = [empresa_uuid];

  if (filters.data) {
    query += " AND DATE(a.criado_em) = ?";
    params.push(filters.data);
  }

  if (filters.instancia && filters.instancia !== "Todos") {
    query += " AND COALESCE(i.nome, BIN_TO_UUID(i.uuid)) = ?";
    params.push(filters.instancia);
  }

  if (filters.componente && filters.componente !== "Todos") {
    query += " AND c.nome = ?";
    params.push(filters.componente);
  }

  if (filters.severidade && filters.severidade !== "Todos") {
    query += " AND a.prioridade = ?";
    params.push(Number(filters.severidade));
  }

  if (filters.status && filters.status !== "Todos") {
    query += " AND a.status = ?";
    params.push(Number(filters.status));
  }

  if (filters.resolvido_por && filters.resolvido_por !== "Todos") {
    query += " AND a.responsavel = UUID_TO_BIN(?)";
    params.push(filters.resolvido_por);
  }

  query += " ORDER BY a.criado_em DESC;";

  const alerts = await database.execute(query, params);

  const queryUsuarios = `
    SELECT
      BIN_TO_UUID(uuid) AS uuid,
      nome
    FROM usuario
    WHERE empresa_uuid = UUID_TO_BIN(?)
      AND deletado_em IS NULL
    ORDER BY nome ASC;`;

  const usuarios = await database.execute(queryUsuarios, [empresa_uuid]);

  return { alerts, usuarios };
}

async function getResumoAlertas(empresa_uuid) {
  // ALTERADO: ativos = pendente (1) + em trabalho (2); resolvido = 3
  const query = `
    SELECT
      COUNT(CASE WHEN a.status IN (1, 2) AND a.prioridade = 2 THEN a.uuid END) AS criticos_ativos,
      COUNT(CASE WHEN a.status IN (1, 2) AND a.prioridade = 1 THEN a.uuid END) AS atencao_ativos,
      COUNT(CASE WHEN a.status = 3 AND DATE(a.data_hora_resolvido) = CURDATE() THEN a.uuid END) AS resolvidos_hoje
    FROM alerta a
    JOIN instancia i ON i.uuid = a.instancia_tem_componente_instancia_uuid
    JOIN microsservico m ON m.uuid = i.microsservico_uuid
    WHERE m.empresa_uuid = UUID_TO_BIN(?)
      AND i.deletado_em IS NULL
      AND a.prioridade IN (1, 2);`;

  const rows = await database.execute(query, [empresa_uuid]);
  return rows[0];
}

async function alterResponsavel(responsavel, empresa_uuid, uuid) {
  // ALTERADO: só atribui alerta pendente (1) e passa para em trabalho (2)
  const query = `
    UPDATE alerta
    SET
      status = 2,
      responsavel = UUID_TO_BIN(?),
      empresa_uuid = UUID_TO_BIN(?)
    WHERE uuid = UUID_TO_BIN(?)
      AND status = 1
      AND instancia_tem_componente_instancia_uuid IN (
        SELECT i.uuid
        FROM instancia i
        JOIN microsservico m ON m.uuid = i.microsservico_uuid
        WHERE m.empresa_uuid = UUID_TO_BIN(?)
          AND i.deletado_em IS NULL
      );`;

  return await database.execute(query, [responsavel, empresa_uuid, uuid, empresa_uuid]);
}

async function concluirAlerta(empresa_uuid, uuid) {
  // ALTERADO: conclui alerta em trabalho (2) e passa para resolvido (3)
  const query = `
    UPDATE alerta
    SET
      status = 3,
      data_hora_resolvido = CURRENT_TIMESTAMP()
    WHERE uuid = UUID_TO_BIN(?)
      AND status = 2
      AND responsavel IS NOT NULL
      AND instancia_tem_componente_instancia_uuid IN (
        SELECT i.uuid
        FROM instancia i
        JOIN microsservico m ON m.uuid = i.microsservico_uuid
        WHERE m.empresa_uuid = UUID_TO_BIN(?)
          AND i.deletado_em IS NULL
      );`;

  return await database.execute(query, [uuid, empresa_uuid]);
}

async function getRanking(empresa_uuid) {
  // ALTERADO: resolvido = 3
  const query = `
    SELECT
      BIN_TO_UUID(u.uuid) AS uuid,
      u.nome,
      COUNT(a.uuid) AS total
    FROM alerta a
    JOIN usuario u
      ON u.uuid = a.responsavel
     AND u.empresa_uuid = a.empresa_uuid
    WHERE a.status = 3
      AND a.responsavel IS NOT NULL
      AND a.prioridade IN (1, 2)
      AND a.data_hora_resolvido >= DATE_SUB(NOW(), INTERVAL 31 DAY)
      AND a.instancia_tem_componente_instancia_uuid IN (
        SELECT i.uuid
        FROM instancia i
        JOIN microsservico m ON m.uuid = i.microsservico_uuid
        WHERE m.empresa_uuid = UUID_TO_BIN(?)
          AND i.deletado_em IS NULL
      )
    GROUP BY u.uuid, u.nome
    ORDER BY total DESC, u.nome ASC
    LIMIT 3;`;

  return await database.execute(query, [empresa_uuid]);
}

export default {
  getAll,
  getResumoAlertas,
  alterResponsavel,
  concluirAlerta,
  getRanking
};