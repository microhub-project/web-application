import database from "../database/config.js";

const MARGEM = 0.10;

const SEVERIDADE = `
  CASE
    WHEN (itc.limite_maximo IS NOT NULL AND a.valor_detectado >= itc.limite_maximo)
      OR (itc.limite_minimo IS NOT NULL AND a.valor_detectado <= itc.limite_minimo) THEN 3
    WHEN (itc.limite_maximo IS NOT NULL AND a.valor_detectado >= itc.limite_maximo * (1 - ${MARGEM}))
      OR (itc.limite_minimo IS NOT NULL AND a.valor_detectado <= itc.limite_minimo * (1 + ${MARGEM})) THEN 2
    ELSE NULL
  END
`;

const getAll = async (empresa_uuid, filters = {}) => {
  let query = `
    SELECT
      BIN_TO_UUID(a.uuid) AS uuid,
      ${SEVERIDADE} AS prioridade,
      a.descricao,
      a.valor_detectado,
      a.status,
      a.criado_em,
      a.data_hora_resolvido,
      BIN_TO_UUID(a.responsavel) AS resolvido_por,
      i.nome AS instancia,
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
  `;

  const params = [empresa_uuid];

  if (filters.data) {
    query += " AND DATE(a.criado_em) = ?";
    params.push(filters.data);
  }

  if (filters.instancia && filters.instancia !== "Todos") {
    query += " AND i.nome = ?";
    params.push(filters.instancia);
  }

  if (filters.componente && filters.componente !== "Todos") {
    query += " AND c.nome = ?";
    params.push(filters.componente);
  }

  if (filters.severidade && filters.severidade !== "Todos") {
    query += " AND " + SEVERIDADE + " = ?";
    params.push(filters.severidade);
  }

  if (filters.status && filters.status !== "Todos") {
    query += " AND a.status = ?";
    params.push(filters.status);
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

const alterResponsavel = async (responsavel, empresa_uuid, uuid) => {
  const query = `
    UPDATE alerta
    SET
      status = 1,
      responsavel = UUID_TO_BIN(?),
      empresa_uuid = UUID_TO_BIN(?)
    WHERE uuid = UUID_TO_BIN(?)
      AND status = 2
      AND instancia_tem_componente_instancia_uuid IN (
        SELECT i.uuid
        FROM instancia i
        JOIN microsservico m ON i.microsservico_uuid = m.uuid
        WHERE m.empresa_uuid = UUID_TO_BIN(?)
      );
  `;
  const result = await database.execute(query, [responsavel, empresa_uuid, uuid, empresa_uuid]);
  return result;
};

const concluirAlerta = async (empresa_uuid, uuid) => {
  const query = `
    UPDATE alerta
    SET
      status = 0,
      data_hora_resolvido = CURRENT_TIMESTAMP()
    WHERE uuid = UUID_TO_BIN(?)
      AND status = 1
      AND instancia_tem_componente_instancia_uuid IN (
        SELECT i.uuid
        FROM instancia i
        JOIN microsservico m ON i.microsservico_uuid = m.uuid
        WHERE m.empresa_uuid = UUID_TO_BIN(?)
      );
  `;
  const result = await database.execute(query, [uuid, empresa_uuid]);
  return result;
};

const getRanking = async (empresa_uuid) => {
  const query = `
    SELECT
      i.nome AS instancia,
      COUNT(*) AS total,
      SUM(CASE WHEN ${SEVERIDADE} = 3 THEN 1 ELSE 0 END) AS criticos,
      SUM(CASE WHEN ${SEVERIDADE} = 2 THEN 1 ELSE 0 END) AS atencao
    FROM alerta a
    JOIN instancia_tem_componente itc
      ON a.instancia_tem_componente_componente_uuid = itc.componente_uuid
     AND a.instancia_tem_componente_instancia_uuid = itc.instancia_uuid
    JOIN instancia i
      ON itc.instancia_uuid = i.uuid
    JOIN microsservico m
      ON i.microsservico_uuid = m.uuid
    WHERE m.empresa_uuid = UUID_TO_BIN(?)
      AND a.criado_em >= DATE_SUB(NOW(), INTERVAL 31 DAY)
      AND ${SEVERIDADE} IS NOT NULL
    GROUP BY i.uuid, i.nome
    ORDER BY total DESC, i.nome ASC
    LIMIT 3;
  `;
  const ranking = await database.execute(query, [empresa_uuid]);
  return ranking;
};

export default {
  getAll,
  alterResponsavel,
  concluirAlerta,
  getRanking
};
