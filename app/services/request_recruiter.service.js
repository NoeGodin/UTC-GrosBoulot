"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";
import { pool } from "../db/db.js";
import { userService } from "./user.service.js";
import { organisationService } from "./organisation.service.js";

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
      const userCheck = await userService.userExists(email);
      if (userCheck.recruiterOrganisationSiren) {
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
      const userCheck = userService.userExists(email);

      if (userCheck.recruiterOrganisationSiren) {
        throw new Error("User is already a recruiter for an organization");
      }

      await organisationService.organisationExists(organisationSiren);
      await this.requestExists(email, organisationSiren);

      await pool.query(
        "INSERT INTO request_recruiter (email, organisationSiren, status) VALUES (?, ?, 'en attente')",
        [email, organisationSiren],
      );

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
      const requestCheck = await this.requestExists(email, organisationSiren);

      // rien faire si statut meme
      if (requestCheck.status === status) {
        return requestCheck;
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
  /**
   * Vérifie si un requête recruteur existe
   * @param {string} email - Email de l'utilisateur
   * @param {number} organisationSiren - SIREN de l'organisation
   * @param {boolean} [inverseLogic=false] - Si true, lance une erreur si la requête recruteur existe déjà
   * @returns {Promise<object>} - requête recruteur s'il existe
   * @throws {Error} - Si throwError est true et que requête recruteur n'existe pas
   */
  async requestExists(email, organisationSiren, inverseLogic = false) {
    try {
      const [requestCheck] = await pool.query(
        "SELECT * FROM request_recruiter WHERE email = ? AND organisationSiren = ?",
        [email, organisationSiren],
      );

      if (requestCheck.length === 0 && !inverseLogic) {
        throw new Error("Recruiter request not found");
      }
      if (requestCheck.length > 0 && inverseLogic) {
        throw new Error("Recruiter request already exists");
      }
      return requestCheck[0];
    } catch (error) {
      throw error;
    }
  },
};

export { requestRecruiterService };
