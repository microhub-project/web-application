import database from "../database/config.js";

const getAll = async (empresa_uuid, filters = {}) => {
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
    JOIN instancia i
      ON itc.instancia_uuid = i.uuid
    JOIN microsservico m
      ON i.microsservico_uuid = m.uuid
    JOIN componente c
      ON itc.componente_uuid = c.uuid
    WHERE m.empresa_uuid = UUID_TO_BIN(?)
      AND i.deletado_em IS NULL
      AND a.prioridade IN (1, 2)
  `;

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

  const usuarios = await database.execute(
    `SELECT BIN_TO_UUID(uuid) AS uuid, nome
     FROM usuario
     WHERE empresa_uuid = UUID_TO_BIN(?) AND deletado_em IS NULL
     ORDER BY nome ASC`,
    [empresa_uuid]
  );

  return {
    alerts,
    usuarios
  };
};

const getResumoAlertas = async (empresa_uuid) => {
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
      AND a.prioridade IN (1, 2);
  `;

  const rows = await database.execute(query, [empresa_uuid]);
  return rows[0];
};

const alterResponsavel = async (responsavel, empresa_uuid, uuid) => {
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
        JOIN microsservico m ON i.microsservico_uuid = m.uuid
        WHERE m.empresa_uuid = UUID_TO_BIN(?)
          AND i.deletado_em IS NULL
      );
  `;
  const result = await database.execute(query, [responsavel, empresa_uuid, uuid, empresa_uuid]);
  return result;
};

const concluirAlerta = async (empresa_uuid, uuid) => {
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
        JOIN microsservico m ON i.microsservico_uuid = m.uuid
        WHERE m.empresa_uuid = UUID_TO_BIN(?)
          AND i.deletado_em IS NULL
      );
  `;
  const result = await database.execute(query, [uuid, empresa_uuid]);
  return result;
};

const getRanking = async (empresa_uuid) => {
  const query = `
    SELECT
      COALESCE(i.nome, BIN_TO_UUID(i.uuid)) AS instancia,
      COUNT(a.uuid) AS total,
      COUNT(CASE WHEN a.prioridade = 2 THEN a.uuid END) AS criticos,
      COUNT(CASE WHEN a.prioridade = 1 THEN a.uuid END) AS atencao,
      COUNT(CASE WHEN a.status IN (1, 2) THEN a.uuid END) AS ativos
    FROM alerta a
    JOIN instancia i
      ON a.instancia_tem_componente_instancia_uuid = i.uuid
    JOIN microsservico m
      ON i.microsservico_uuid = m.uuid
    WHERE m.empresa_uuid = UUID_TO_BIN(?)
      AND i.deletado_em IS NULL
      AND a.prioridade IN (1, 2)
      AND a.criado_em >= NOW() - INTERVAL 30 DAY
    GROUP BY i.uuid, i.nome
    ORDER BY total DESC, ativos DESC, instancia ASC
    LIMIT 3;
  `;
  const ranking = await database.execute(query, [empresa_uuid]);
  return ranking;
};

export default {
  getAll,
  getResumoAlertas,
  alterResponsavel,
  concluirAlerta,
  getRanking
};
