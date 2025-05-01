"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";
import { pool } from "../db/db.js";
import { userService } from "./user.service.js";
import { offerService } from "./offer.service.js";
import { paginateQuery } from "../utils/pagination.js";

const candidacyService = {
  /**
   * Vérifie si une offre appartient à une organisation spécifique
   * @param {number} offerId - ID de l'offre
   * @param {number} organisationSiren - SIREN de l'organisation du recruteur
   * @returns {Promise<boolean>} - true si l'offre appartient à l'organisation, false sinon
   */
  async isOfferFromOrganisation(offerId, organisationSiren) {
    if (!organisationSiren) {
      return false;
    }

    try {
      await offerService.offerExists(offerId);

      // offre appartient à l'organisation du recruteur
      const [result] = await pool.query(
        `
        SELECT EXISTS(
          SELECT 1 
          FROM offers o
          JOIN job_sheets j ON o.jobSheetId = j.id
          WHERE o.id = ? AND j.organisationSiren = ?
        ) as is_from_organisation`,
        [offerId, organisationSiren],
      );

      return result[0].is_from_organisation === 1;
    } catch (error) {
      throw error;
    }
  },

  async getAllCandidacies() {
    try {
      const [candidacies] = await pool.query(`
        SELECT c.*, o.validityDate, o.state as offerState, j.title as jobTitle 
        FROM candidacies c
        JOIN offers o ON c.offerId = o.id
        JOIN job_sheets j ON o.jobSheetId = j.id
        ORDER BY c.createdAt DESC
      `);
      return candidacies;
    } catch (error) {
      throw error;
    }
  },

  async getCandidaciesByUser(email) {
    try {
      await userService.userExists(email);

      const [candidacies] = await pool.query(
        `
        SELECT c.*, o.validityDate, o.state as offerState, j.title as jobTitle 
        FROM candidacies c
        JOIN offers o ON c.offerId = o.id
        JOIN job_sheets j ON o.jobSheetId = j.id
        WHERE c.email = ?
        ORDER BY c.createdAt DESC
      `,
        [email],
      );

      return candidacies;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Récupère toutes les candidatures pour une offre spécifique avec pagination
   * @param {number} offerId - ID de l'offre
   * @param {number} page - Numéro de page (par défaut: 1)
   * @param {number} limit - Nombre d'éléments par page (par défaut: 10)
   * @param {string} search - Terme de recherche (optionnel)
   * @returns {Promise<Object>} Résultat paginé des candidatures
   */
  async getCandidaciesByOffer(offerId, page = 1, limit = 10, search = "") {
    try {
      await offerService.offerExists(offerId);

      const baseQuery = `
      SELECT 
        c.email, 
        c.offerId, 
        c.status, 
        c.createdAt, 
        c.updatedAt,
        u.firstName, 
        u.lastName, 
        u.mobile
      FROM candidacies c
      JOIN users u ON c.email = u.email
      WHERE c.offerId = ?
    `;

      const searchFields = ["c.email", "u.firstName", "u.lastName"];

      const result = await paginateQuery({
        baseQuery,
        searchFields,
        params: { page, limit, search },
        orderBy: "c.createdAt DESC",
        baseParams: [offerId],
      });

      return {
        candidacies: result.data,
        pagination: result.pagination,
      };
    } catch (error) {
      throw error;
    }
  },

  async getCandidacy(email, offerId) {
    try {
      const candidacy = await this.candidacyExists(email, offerId);

      // pièces jointes associées
      const [attachmentsResult] = await pool.query(
        "SELECT id, path, name, createdAt, updatedAt FROM attachements WHERE emailUser = ? AND offerId = ?",
        [email, offerId],
      );

      const [offerResult] = await pool.query(
        `
        SELECT o.*, j.title as jobTitle, j.organisationSiren, org.name as organisationName
        FROM offers o
        JOIN job_sheets j ON o.jobSheetId = j.id
        JOIN organisations org ON j.organisationSiren = org.siren
        WHERE o.id = ?
      `,
        [offerId],
      );

      const [userResult] = await pool.query(
        "SELECT firstName, lastName, mobile FROM users WHERE email = ?",
        [email],
      );

      return {
        ...candidacy,
        attachments: attachmentsResult,
        offer: offerResult.length > 0 ? offerResult[0] : null,
        user: userResult.length > 0 ? userResult[0] : null,
      };
    } catch (error) {
      throw error;
    }
  },

  async createCandidacy(candidacyData) {
    const { email, offerId, status } = candidacyData;

    const requiredFields = ["email", "offerId"];

    const missingFields = checkProperties(candidacyData, requiredFields);
    if (missingFields) {
      throw new Error(
        `Missing required field${missingFields.length > 1 ? "s" : ""}: ${listToString(missingFields)}`,
      );
    }

    // Valider le statut
    const validStatusValues = ["en attente", "refusé", "accepté"];
    const candidacyStatus = status || "en attente";
    if (!validStatusValues.includes(candidacyStatus)) {
      throw new Error(
        `Invalid status value. Must be one of: ${validStatusValues.join(", ")}`,
      );
    }

    try {
      await userService.userExists(email);
      const offerCheck = await offerService.offerExists(offerId);
      if (offerCheck.state !== "publiée") {
        throw new Error("Cannot apply to an unpublished or expired offer");
      }

      // candidat existe deja
      const [candidacyCheck] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM candidacies WHERE email = ? AND offerId = ?) as exists_value",
        [email, offerId],
      );

      if (candidacyCheck[0].exists_value) {
        throw new Error("User has already applied to this offer");
      }

      await pool.query(
        "INSERT INTO candidacies (email, offerId, status) VALUES (?, ?, ?)",
        [email, offerId, candidacyStatus],
      );

      const [newCandidacy] = await pool.query(
        "SELECT * FROM candidacies WHERE email = ? AND offerId = ?",
        [email, offerId],
      );

      return newCandidacy[0];
    } catch (error) {
      throw error;
    }
  },

  async updateCandidacyStatus(email, offerId, newStatus) {
    const validStatusValues = ["en attente", "refusé", "accepté"];
    if (!validStatusValues.includes(newStatus)) {
      throw new Error(
        `Invalid status value. Must be one of: ${validStatusValues.join(", ")}`,
      );
    }

    try {
      await this.candidacyExists(email, offerId);

      await pool.query(
        "UPDATE candidacies SET status = ? WHERE email = ? AND offerId = ?",
        [newStatus, email, offerId],
      );

      return await this.getCandidacy(email, offerId);
    } catch (error) {
      throw error;
    }
  },

  async deleteCandidacy(email, offerId) {
    try {
      await this.candidacyExists(email, offerId);

      await pool.query(
        "DELETE FROM attachements WHERE emailUser = ? AND offerId = ?",
        [email, offerId],
      );

      await pool.query(
        "DELETE FROM candidacies WHERE email = ? AND offerId = ?",
        [email, offerId],
      );

      return true;
    } catch (error) {
      throw error;
    }
  },
  /**
   * Vérifie si une candidature existe
   * @param {string} email - email de l'utilisateur
   * @param {number} offerId - id de l'offre
   * @returns {Promise<object>} - la candidature si elle existe
   * @throws {Promise<Error>} - Si la candidature n'existe pas
   */
  async candidacyExists(email, offerId) {
    try {
      const [candidacyCheck] = await pool.query(
        `SELECT * FROM candidacies WHERE email = ? AND offerId = ?`,
        [email, offerId],
      );

      if (candidacyCheck.length === 0) {
        throw new Error("Candidacy not found");
      }

      return candidacyCheck[0];
    } catch (error) {
      throw error;
    }
  },
};

export { candidacyService };
