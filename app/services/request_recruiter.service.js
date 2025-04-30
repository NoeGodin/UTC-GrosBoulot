"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";
import { pool } from "../db/db.js";

const requestRecruiterService = {
  /**
   * Récupère toutes les demandes de recruteur avec pagination et recherche
   * @param {Object} options - Options de pagination et recherche
   * @param {number} options.page - Numéro de page
   * @param {number} options.limit - Nombre d'éléments par page
   * @param {string} options.search - Terme de recherche
   * @returns {Object} Résultat paginé des demandes de recruteur
   */
  async getAllRequestRecruiters({ page, limit, search }) {
    try {
      const offset = (page - 1) * limit;

      let query = `
        SELECT rr.*, 
               u.firstName, u.lastName, 
               o.name as organisationName, o.type as organisationType
        FROM request_recruiter rr
        JOIN users u ON rr.email = u.email
        JOIN organisations o ON rr.organisationSiren = o.siren
      `;

      const queryParams = [];

      if (search) {
        query += `
          WHERE u.email LIKE ? 
          OR u.firstName LIKE ? 
          OR u.lastName LIKE ? 
          OR o.name LIKE ?
          OR o.siren LIKE ?
        `;
        const searchTerm = `%${search}%`;
        queryParams.push(
          searchTerm,
          searchTerm,
          searchTerm,
          searchTerm,
          searchTerm,
        );
      }

      const [countResult] = await pool.query(
        `SELECT COUNT(*) as total FROM (${query}) as countTable`,
        queryParams,
      );
      const total = countResult[0].total;

      query += ` ORDER BY rr.createdAt DESC LIMIT ? OFFSET ?`;
      queryParams.push(limit, offset);

      const [requests] = await pool.query(query, queryParams);

      return {
        data: requests,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      throw error;
    }
  },

  /**
   * Vérifie si un utilisateur peut demander à rejoindre une organisation
   * @param {string} email - Email de l'utilisateur
   * @returns {boolean} True si l'utilisateur peut faire une demande, sinon false
   */
  async canUserRequestToBeRecruiter(email) {
    try {
      // user existe ?
      const [userCheck] = await pool.query(
        "SELECT * FROM users WHERE email = ?",
        [email],
      );

      if (userCheck.length === 0) {
        throw new Error("User not found");
      }

      // déjà recruteur ?
      if (userCheck[0].recruiterOrganisationSiren) {
        return false;
      }

      // demande en attente ?
      const [pendingRequest] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM request_recruiter WHERE email = ? AND status = 'en attente') as has_pending",
        [email],
      );

      return pendingRequest[0].has_pending !== 1;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Crée une nouvelle demande de recruteur
   * @param {Object} requestData - Données de la demande
   * @returns {Object} Demande de recruteur créée
   */
  async createRequestRecruiter(requestData) {
    const { email, organisationSiren } = requestData;

    const requiredFields = ["email", "organisationSiren"];

    const missingFields = checkProperties(requestData, requiredFields);
    if (missingFields) {
      throw new Error(
        `Missing required field${missingFields.length > 1 ? "s" : ""}: ${listToString(missingFields)}`,
      );
    }

    try {
      // user existe ?
      const [userCheck] = await pool.query(
        "SELECT * FROM users WHERE email = ?",
        [email],
      );

      if (userCheck.length === 0) {
        throw new Error("User not found");
      }

      // déjà recruteur ?
      if (userCheck[0].recruiterOrganisationSiren) {
        throw new Error("User is already a recruiter for an organization");
      }

      // organisation existe ?
      const [orgCheck] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = ?) as exists_value",
        [organisationSiren],
      );

      if (!orgCheck[0].exists_value) {
        throw new Error("Organization not found");
      }

      // demande existante ?
      const [requestCheck] = await pool.query(
        "SELECT * FROM request_recruiter WHERE email = ? AND organisationSiren = ?",
        [email, organisationSiren],
      );

      if (requestCheck.length > 0) {
        // Si la demande existe et est refusée, on peut la mettre à jour
        if (requestCheck[0].status === "refusé") {
          await pool.query(
            "UPDATE request_recruiter SET status = 'en attente', updatedAt = CURRENT_TIMESTAMP WHERE email = ? AND organisationSiren = ?",
            [email, organisationSiren],
          );
        } else {
          throw new Error(
            "A request for this user and organization already exists",
          );
        }
      } else {
        await pool.query(
          "INSERT INTO request_recruiter (email, organisationSiren, status) VALUES (?, ?, 'en attente')",
          [email, organisationSiren],
        );
      }

      const [newRequest] = await pool.query(
        `
        SELECT rr.*, o.name as organisationName, o.type as organisationType
        FROM request_recruiter rr
        JOIN organisations o ON rr.organisationSiren = o.siren
        WHERE rr.email = ? AND rr.organisationSiren = ?
      `,
        [email, organisationSiren],
      );

      return newRequest[0];
    } catch (error) {
      throw error;
    }
  },

  /**
   * Met à jour le statut d'une demande de recruteur
   * @param {string} email - Email de l'utilisateur
   * @param {number} organisationSiren - SIREN de l'organisation
   * @param {string} status - Nouveau statut
   * @returns {Object} Demande de recruteur mise à jour
   */
  async updateRequestRecruiterStatus(email, organisationSiren, status) {
    const validStatusValues = ["en attente", "refusé", "accepté"];
    if (!validStatusValues.includes(status)) {
      throw new Error(
        `Invalid status value. Must be one of: ${validStatusValues.join(", ")}`,
      );
    }

    try {
      const [requestCheck] = await pool.query(
        "SELECT * FROM request_recruiter WHERE email = ? AND organisationSiren = ?",
        [email, organisationSiren],
      );

      if (requestCheck.length === 0) {
        throw new Error("Recruiter request not found");
      }

      // rien faire si statut meme
      if (requestCheck[0].status === status) {
        return requestCheck[0];
      }

      await pool.query(
        "UPDATE request_recruiter SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE email = ? AND organisationSiren = ?",
        [status, email, organisationSiren],
      );

      // utilisateur --> recruteur
      if (status === "accepté") {
        await pool.query(
          "UPDATE users SET recruiterOrganisationSiren = ? WHERE email = ?",
          [organisationSiren, email],
        );
      }

      const [updatedRequest] = await pool.query(
        `
        SELECT rr.*, o.name as organisationName, o.type as organisationType
        FROM request_recruiter rr
        JOIN organisations o ON rr.organisationSiren = o.siren
        WHERE rr.email = ? AND rr.organisationSiren = ?
      `,
        [email, organisationSiren],
      );

      return updatedRequest[0];
    } catch (error) {
      throw error;
    }
  },
};

export { requestRecruiterService };
