import database from "../database/config.js";

async function countInstancias(empresa_uuid) {
  const query = `
    SELECT COUNT(*) AS total
    FROM instancia i
    JOIN microsservico m ON m.uuid = i.microsservico_uuid
    WHERE m.empresa_uuid = UUID_TO_BIN(?)
      AND i.deletado_em IS NULL;`;

  const rows = await database.execute(query, [empresa_uuid]);
  return rows[0].total;
}

async function getTop4Componentes(empresa_uuid) {
  const query = `
    SELECT
      c.nome_tecnico AS componente,
      COUNT(CASE WHEN a.criado_em >= NOW() - INTERVAL 30 DAY THEN a.uuid END) AS em_30_dias,
      COUNT(CASE WHEN a.status IN (1, 2) THEN a.uuid END) AS ativos
    FROM instancia_tem_componente itc
    JOIN instancia i ON i.uuid = itc.instancia_uuid
    JOIN microsservico m ON m.uuid = i.microsservico_uuid
    JOIN componente c ON c.uuid = itc.componente_uuid
    LEFT JOIN alerta a
      ON a.instancia_tem_componente_componente_uuid = itc.componente_uuid
     AND a.instancia_tem_componente_instancia_uuid = itc.instancia_uuid
     AND a.prioridade IN (1, 2)
    WHERE m.empresa_uuid = UUID_TO_BIN(?)
      AND itc.monitorado = 1
      AND itc.deletado_em IS NULL
      AND i.deletado_em IS NULL
    GROUP BY c.uuid, c.nome_tecnico
    ORDER BY em_30_dias DESC, ativos DESC, c.nome_tecnico ASC
    LIMIT 4;`;

  return await database.execute(query, [empresa_uuid]);
}

async function getResumoAlertas(empresa_uuid) {
  const query = `
    SELECT
      COUNT(CASE WHEN a.status IN (1, 2) AND a.prioridade = 2 THEN a.uuid END) AS criticos_ativos,
      COUNT(CASE WHEN a.status IN (1, 2) AND a.prioridade = 1 THEN a.uuid END) AS atencao_ativos,
      COUNT(CASE WHEN a.criado_em >= NOW() - INTERVAL 30 DAY THEN a.uuid END) AS em_30_dias,
      COUNT(CASE WHEN a.criado_em >= NOW() - INTERVAL 7 DAY THEN a.uuid END) AS ultimos_7_dias,
      COUNT(CASE WHEN a.criado_em >= NOW() - INTERVAL 14 DAY
                  AND a.criado_em < NOW() - INTERVAL 7 DAY
                 THEN a.uuid END) AS semana_anterior,
      COUNT(CASE WHEN a.criado_em >= CURDATE() - INTERVAL 6 DAY
                  AND NOT (a.status = 3 AND a.responsavel IS NULL)
                 THEN a.uuid END) AS para_equipe_7_dias
    FROM alerta a
    JOIN instancia i ON i.uuid = a.instancia_tem_componente_instancia_uuid
    JOIN microsservico m ON m.uuid = i.microsservico_uuid
    WHERE m.empresa_uuid = UUID_TO_BIN(?)
      AND i.deletado_em IS NULL
      AND a.prioridade IN (1, 2);`;

  const rows = await database.execute(query, [empresa_uuid]);
  return rows[0];
}

async function getHorarioDePico(empresa_uuid) {
  const query = `
    SELECT
      DAYOFWEEK(a.criado_em) AS dia_semana,
      HOUR(a.criado_em) AS hora,
      COUNT(a.uuid) AS total,
      COUNT(CASE WHEN a.prioridade = 2 THEN a.uuid END) AS criticos
    FROM alerta a
    JOIN instancia i ON i.uuid = a.instancia_tem_componente_instancia_uuid
    JOIN microsservico m ON m.uuid = i.microsservico_uuid
    WHERE m.empresa_uuid = UUID_TO_BIN(?)
      AND i.deletado_em IS NULL
      AND a.prioridade IN (1, 2)
      AND a.criado_em >= NOW() - INTERVAL 30 DAY
    GROUP BY dia_semana, hora
    ORDER BY total DESC, criticos DESC, dia_semana ASC, hora ASC
    LIMIT 1;`;

  const rows = await database.execute(query, [empresa_uuid]);
  if (rows.length === 0) {
    return null;
  }
  return rows[0];
}

async function getAlertasAtivos(empresa_uuid) {
  const query = `
    SELECT
      a.prioridade,
      BIN_TO_UUID(i.uuid) AS instancia_uuid,
      COALESCE(i.nome, BIN_TO_UUID(i.uuid)) AS instancia,
      c.nome_tecnico AS componente,
      c.unidade_medida,
      a.valor_detectado,
      a.criado_em
    FROM alerta a
    JOIN instancia i ON i.uuid = a.instancia_tem_componente_instancia_uuid
    JOIN microsservico m ON m.uuid = i.microsservico_uuid
    JOIN componente c ON c.uuid = a.instancia_tem_componente_componente_uuid
    WHERE m.empresa_uuid = UUID_TO_BIN(?)
      AND i.deletado_em IS NULL
      AND a.status IN (1, 2)
      AND a.prioridade IN (1, 2)
    ORDER BY a.prioridade DESC, a.criado_em ASC
    LIMIT 20;`;

  return await database.execute(query, [empresa_uuid]);
}

async function getAlertasPorInstancia(empresa_uuid) {
  const query = `
    SELECT
      BIN_TO_UUID(i.uuid) AS instancia_uuid,
      COALESCE(i.nome, BIN_TO_UUID(i.uuid)) AS instancia,
      COUNT(a.uuid) AS em_30_dias,
      COUNT(CASE WHEN a.prioridade = 2 THEN a.uuid END) AS criticos,
      COUNT(CASE WHEN a.prioridade = 1 THEN a.uuid END) AS atencao,
      COUNT(CASE WHEN a.status IN (1, 2) THEN a.uuid END) AS ativos
    FROM alerta a
    JOIN instancia i ON i.uuid = a.instancia_tem_componente_instancia_uuid
    JOIN microsservico m ON m.uuid = i.microsservico_uuid
    WHERE m.empresa_uuid = UUID_TO_BIN(?)
      AND i.deletado_em IS NULL
      AND a.prioridade IN (1, 2)
      AND a.criado_em >= NOW() - INTERVAL 30 DAY
    GROUP BY i.uuid, i.nome
    ORDER BY em_30_dias DESC, ativos DESC, instancia ASC
    LIMIT 3;`;

  return await database.execute(query, [empresa_uuid]);
}

async function getVolume7Dias(empresa_uuid) {
  const query = `
    WITH RECURSIVE dias AS (
      SELECT CURDATE() - INTERVAL 6 DAY AS dia
      UNION ALL
      SELECT dia + INTERVAL 1 DAY FROM dias WHERE dia < CURDATE()
    ),
    alertas_da_empresa AS (
      SELECT a.uuid, a.prioridade, a.status, a.criado_em, a.data_hora_resolvido
      FROM alerta a
      JOIN instancia i ON i.uuid = a.instancia_tem_componente_instancia_uuid
      JOIN microsservico m ON m.uuid = i.microsservico_uuid
      WHERE m.empresa_uuid = UUID_TO_BIN(?)
        AND i.deletado_em IS NULL
        AND a.prioridade IN (1, 2)
    ),
    criados AS (
      SELECT DATE(criado_em) AS dia,
             COUNT(CASE WHEN prioridade = 2 THEN uuid END) AS criticos,
             COUNT(CASE WHEN prioridade = 1 THEN uuid END) AS atencao
      FROM alertas_da_empresa
      GROUP BY DATE(criado_em)
    )
    SELECT
      DATE_FORMAT(d.dia, '%Y-%m-%d') AS dia,
      COALESCE(c.criticos, 0) AS criticos,
      COALESCE(c.atencao, 0) AS atencao
    FROM dias d
    LEFT JOIN criados c ON c.dia = d.dia
    ORDER BY d.dia;`;

  return await database.execute(query, [empresa_uuid]);
}

async function getResolvidosPelaEquipe(empresa_uuid) {
  const query = `
    SELECT COUNT(a.uuid) AS total
    FROM alerta a
    JOIN instancia i ON i.uuid = a.instancia_tem_componente_instancia_uuid
    JOIN microsservico m ON m.uuid = i.microsservico_uuid
    WHERE m.empresa_uuid = UUID_TO_BIN(?)
      AND i.deletado_em IS NULL
      AND a.prioridade IN (1, 2)
      AND a.status = 3
      AND a.responsavel IS NOT NULL
      AND a.data_hora_resolvido >= NOW() - INTERVAL 30 DAY;`;

  const rows = await database.execute(query, [empresa_uuid]);
  return rows[0].total;
}

export default {
  countInstancias,
  getTop4Componentes,
  getResumoAlertas,
  getHorarioDePico,
  getAlertasAtivos,
  getAlertasPorInstancia,
  getVolume7Dias,
  getResolvidosPelaEquipe
};
