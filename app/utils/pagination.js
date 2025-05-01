import { pool } from "../db/db.js";

/**
 * Fonction utilitaire pour gérer la pagination et la recherche sur n'importe quelle table
 * @param {Object} options - Options de configuration
 * @param {string} options.baseQuery - Requête SQL de base (SELECT ... FROM ... JOIN ...)
 * @param {Array} options.searchFields - Champs sur lesquels effectuer la recherche
 * @param {Object} options.params - Paramètres de pagination et recherche
 * @param {number} options.params.page - Numéro de page
 * @param {number} options.params.limit - Nombre d'éléments par page
 * @param {string} options.params.search - Terme de recherche (optionnel)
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
    const queryParams = [...baseParams];

    // RECHERCHE
    if (search && searchFields.length > 0) {
      const searchConditions = searchFields
        .map((field) => `${field} LIKE ?`)
        .join(" OR ");
      query += query.includes("WHERE")
        ? ` AND (${searchConditions})`
        : ` WHERE (${searchConditions})`;

      const searchTerm = `%${search}%`;
      searchFields.forEach(() => queryParams.push(searchTerm));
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
