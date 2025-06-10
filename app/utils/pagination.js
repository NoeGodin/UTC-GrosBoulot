import { pool } from "../db/db.js";

/**
 * Fonction utilitaire pour gérer la pagination et la recherche sur n'importe quelle table
 * @param {Object} options - Options de configuration
 * @param {string} options.baseQuery - Requête SQL de base (SELECT ... FROM ... JOIN ...)
 * @param {Array} options.searchFields - Champs sur lesquels effectuer la recherche
 * @param {Object} options.params - Paramètres de pagination et recherche
 * @param {string} options.orderBy - Clause ORDER BY (par défaut: "createdAt DESC")
 * @param {Array} options.baseParams - Paramètres de base pour la requête (optionnel)
 * @returns {Object} Résultat paginé avec les données et les informations de pagination
 */
export async function paginateQuery({
  baseQuery,
  searchFields,
  params,
  orderBy = "createdAt DESC",
  baseParams = [],
}) {
  try {
    const { page = 1, limit = 10, search } = params;
    const offset = (page - 1) * limit;

    let query = baseQuery;
    let queryParams = [...baseParams];

    // RECHERCHE
    if (search && searchFields.length > 0) {
      let result;
      if (typeof search === 'string') {
        result = generateSearchFromStr(query, search, searchFields);
      } else {
        result = generateSearchFromObj(query, search);
      }

      query = result.newSqlQuery;
      queryParams = queryParams.concat(result.sqlQueryParameterValues);
    }

    // COMPTER NOMBRE TOTAL
    const countQuery = `SELECT COUNT(*) as total FROM (${query}) as countTable`;
    const [countResult] = await pool.query(countQuery, queryParams);
    const total = countResult[0].total;

    // ORDRE ET LIMIT
    query += ` ORDER BY ${orderBy} LIMIT ? OFFSET ?`;
    queryParams.push(parseInt(limit), offset);

    // EXEC
    const [data] = await pool.query(query, queryParams);

    return {
      data,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    throw error;
  }
}

function appendToQuery(sqlQuery, searchConditions) {
  if (searchConditions.length <= 0)
    return sqlQuery;
  return sqlQuery + (sqlQuery.includes("WHERE")
    ? ` AND (${searchConditions})`
    : ` WHERE (${searchConditions})`);
}

function generateSearchFromObj(sqlQuery, searchObj) {
  if (searchObj.length == 0)
    return {
      newSqlQuery: sqlQuery,
      sqlQueryParameterValues: []
    };
  
  const patternFilters = searchObj.filter((s) => !s.operator);
  const operatorFilters = searchObj.filter((s) => s.operator);

  // S.field is safe as it is coder input
  const patternSearchConditions = patternFilters
    .map((s) => `${s.field} LIKE ?`)
    .join(" AND ");
  
  const operatorSearchConditions = operatorFilters
    .map((s) => `${s.field} ${s.operator} ?` )
    .join(" AND ");

  let newSqlQuery = appendToQuery(sqlQuery, patternSearchConditions)
  newSqlQuery = appendToQuery(newSqlQuery, operatorSearchConditions)

  //s.fieldValue is unsafe, but it will only be used in a prepared statement.
  return {
    newSqlQuery: newSqlQuery,
    sqlQueryParameterValues: patternFilters
    .map((s) => `%${s.fieldValue}%`)
    .concat(operatorFilters.map((s) => s.fieldValue))
  };
}

function generateSearchFromStr(sqlQuery, searchString, searchFields) {
  if (searchString.length == 0)
    return {
      newSqlQuery: sqlQuery,
      sqlQueryParameterValues: []
    };

  const searchConditions = searchFields
    .map((field) => `${field} LIKE ?`)
    .join(" OR ");

  const newSqlQuery = appendToQuery(sqlQuery, searchConditions)

  return {
    newSqlQuery: newSqlQuery,
    sqlQueryParameterValues: searchFields.map(() => `%${searchString}%`)
  };
}