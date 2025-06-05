"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";
import { pool } from "../db/db.js";
import { userService } from "./user.service.js";
import { organisationService } from "./organisation.service.js";
import { paginateQuery } from "../utils/pagination.js";
import { emailService } from "./mail.service.js";

const requestOrganisationService = {
  /**
   * Récupère toutes les demandes d'organisation avec pagination et recherche
   * @param {Object} options - Options de pagination et recherche
   * @param {number} options.page - Numéro de page
   * @param {number} options.limit - Nombre d'éléments par page
   * @param {string} options.search - Terme de recherche
   * @returns {Object} Résultat paginé des demandes d'organisation
   */
  async getAllRequestOrganisations({ page, limit, search }) {
    try {
      const baseQuery = `
      SELECT ro.*, u.firstName, u.lastName, u.email, o.name as organisationName
      FROM request_organisation ro
      JOIN users u ON ro.requester = u.email
      JOIN organisations o ON ro.siren = o.siren
    `;

      const searchFields = [
        "u.email",
        "u.firstName",
        "u.lastName",
        "ro.name",
        "ro.siren",
      ];

      const result = await paginateQuery({
        baseQuery,
        searchFields,
        params: { page, limit, search },
        orderBy: "ro.createdAt DESC",
      });

      return {
        requests: result.data,
        total: result.pagination.total,
        totalPages: result.pagination.totalPages,
        currentPage: result.pagination.page,
        limit: result.pagination.limit,
        search,
      };
    } catch (error) {
      throw error;
    }
  },

  /**
   * Vérifie si un utilisateur peut demander à rejoindre une organisation
   * @param {string} email - Email de l'utilisateur
   * @returns {Promise<boolean>} True si l'utilisateur peut faire une demande, sinon false
   */
  async canUserRequestOrganisation(email) {
    try {
      const userCheck = await userService.userExists(email);
      if (userCheck.recruiterOrganisationSiren) {
        return false;
      }

      // dejà requete
      const [pendingRequest] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM request_organisation WHERE requester = ? AND status = 'en attente') as has_pending",
        [email],
      );
      return pendingRequest[0].has_pending !== 1;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Crée une nouvelle demande d'organisation
   * @param {Object} requestData - Données de la demande
   * @returns {Object} Demande d'organisation créée
   */
  async createRequestOrganisation(requestData) {
    const { siren, name, type, headOffice, requester } = requestData;

    const requiredFields = ["siren", "name", "type", "headOffice", "requester"];

    const missingFields = checkProperties(requestData, requiredFields);
    if (missingFields) {
      throw new Error(
        `Missing required field${missingFields.length > 1 ? "s" : ""}: ${listToString(missingFields)}`,
      );
    }

    try {
      const userCheck = await userService.userExists(requester);
      if (userCheck.recruiterOrganisationSiren) {
        throw new Error("User is already a recruiter for an organization");
      }
      await organisationService.organisationExists(siren);

      // deja demande ?
      const [requestCheck] = await pool.query(
        "SELECT * FROM request_organisation WHERE siren = ?",
        [siren],
      );

      if (requestCheck.length > 0) {
        // Si la demande existe et est refusée, on peut la mettre à jour
        if (requestCheck[0].status === "refusé") {
          await pool.query(
            "UPDATE request_organisation SET name = ?, type = ?, headOffice = ?, requester = ?, status = 'en attente', updatedAt = CURRENT_TIMESTAMP WHERE siren = ?",
            [name, type, headOffice, requester, siren],
          );
        } else {
          throw new Error("A request for this organization already exists");
        }
      } else {
        await pool.query(
          "INSERT INTO request_organisation (siren, name, type, headOffice, requester, status) VALUES (?, ?, ?, ?, ?, 'en attente')",
          [siren, name, type, headOffice, requester],
        );
      }

      const [newRequest] = await pool.query(
        "SELECT * FROM request_organisation WHERE siren = ?",
        [siren],
      );

      return newRequest[0];
    } catch (error) {
      throw error;
    }
  },

  /**
   * Met à jour le statut d'une demande d'organisation
   * @param {number} siren - SIREN de l'organisation
   * @param {string} status - Nouveau statut
   * @returns {Object} Demande d'organisation mise à jour
   */
  async updateRequestOrganisationStatus(siren, status) {
    // statut correct
    const validStatusValues = ["en attente", "refusé", "accepté"];
    if (!validStatusValues.includes(status)) {
      throw new Error(
        `Invalid status value. Must be one of: ${validStatusValues.join(", ")}`,
      );
    }

    try {
      const [requestCheck] = await pool.query(
        "SELECT * FROM request_organisation WHERE siren = ?",
        [siren],
      );

      if (requestCheck.length === 0) {
        throw new Error("Organisation request not found");
      }

      if (requestCheck[0].status === status) {
        return requestCheck[0];
      }

      await pool.query(
        "UPDATE request_organisation SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE siren = ?",
        [status, siren],
      );

      if (status === "accepté") {
        const { name, type, headOffice, requester } = requestCheck[0];
        await organisationService.organisationExists(siren, true);
        // Créer l'organisation
        await pool.query(
          "INSERT INTO organisations (siren, name, type, headOffice) VALUES (?, ?, ?, ?)",
          [siren, name, type, headOffice],
        );

        // user -> recruteur
        await pool.query(
          "UPDATE users SET recruiterOrganisationSiren = ? WHERE email = ?",
          [siren, requester],
        );
        await emailService.sendOrganisationValidatedMail({
          siren: siren,
          name: name,
          requester: requester,
        });
      }

      // renvoie le bon statut
      const [updatedRequest] = await pool.query(
        "SELECT * FROM request_organisation WHERE siren = ?",
        [siren],
      );

      return updatedRequest[0];
    } catch (error) {
      throw error;
    }
  },
};

export { requestOrganisationService };
