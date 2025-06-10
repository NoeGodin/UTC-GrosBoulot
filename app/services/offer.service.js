"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";
import { pool } from "../db/db.js";
import { jobSheetService } from "./jobsheet.service.js";
import { paginateQuery } from "../utils/pagination.js";
import { organisationService } from "./organisation.service.js";

const offerService = {
  async getAllOffers(page = 1, limit = 10, search = "", showExpired = false) {
    try {
      let baseQuery = `
      SELECT 
        j.id AS jobSheetId, 
        j.title, 
        j.location, 
        j.description,
        j.organisationSiren,
        j.salaryRangeMin,
        j.salaryRangeMax,
        o.id AS offerId, 
        o.jobSheetId AS offerJobSheetId, 
        o.createdAt, 
        o.updatedAt,
        o.validityDate,
        org.name AS organisationName,
        org.type AS organisationType,
        CASE WHEN o.validityDate < CURDATE() THEN TRUE ELSE FALSE END AS isExpired
      FROM offers o 
      LEFT JOIN job_sheets j ON o.jobSheetId = j.id
      LEFT JOIN organisations org ON j.organisationSiren = org.siren
    `;

      if (!showExpired) {
        baseQuery += ` WHERE o.validityDate >= CURDATE() AND o.state = 'publiée'`;
      }

      const searchFields = [
        "j.title",
        "j.location",
        "j.description",
        "org.name",
      ];

      const result = await paginateQuery({
        baseQuery,
        searchFields,
        params: { page, limit, search },
        orderBy: "o.createdAt DESC",
      });

      const offers = result.data.map((offer) => ({
        ...offer,
        isExpired: Boolean(offer.isExpired),
      }));

      return {
        offers,
        total: result.pagination.total,
        totalPages: result.pagination.totalPages,
        currentPage: result.pagination.page,
        limit: result.pagination.limit,
        search,
        showExpired,
      };
    } catch (error) {
      throw error;
    }
  },

  /**
   * Récupère toutes les offres d'une organisation spécifique avec pagination
   * @param {string} organisationSiren - SIREN de l'organisation
   * @param {number} page - Numéro de page
   * @param {number} limit - Nombre d'éléments par page
   * @param {string} search - Terme de recherche (optionnel)
   * @param {boolean} showExpired - Inclure les offres expirées (optionnel)
   * @returns {Object} Résultat paginé des offres de l'organisation
   */
  async getOffersByOrganisation(
    organisationSiren,
    page = 1,
    limit = 10,
    search = "",
    showExpired = false,
  ) {
    try {
      await organisationService.organisationExists(organisationSiren);

      let baseQuery = `
        SELECT j.id                                                          AS jobSheetId,
               j.title,
               j.positionStatus,
               j.manager,
               j.jobType,
               j.location,
               j.workRhythm,
               j.salaryRangeMin,
               j.salaryRangeMax,
               j.description,
               o.id                                                          AS offerId,
               o.state,
               o.validityDate,
               o.indication,
               o.numberOfRequestedPieces,
               o.createdAt,
               o.updatedAt,
               org.name                                                      AS organisationName,
               org.type                                                      AS organisationType,
               CASE WHEN o.validityDate < CURDATE() THEN TRUE ELSE FALSE END AS isExpired
        FROM offers o
               INNER JOIN job_sheets j ON o.jobSheetId = j.id
               INNER JOIN organisations org ON j.organisationSiren = org.siren
        WHERE j.organisationSiren = ?
      `;

      if (!showExpired) {
        baseQuery += ` AND o.validityDate >= CURDATE()`;
      }

      const searchFields = [
        "j.title",
        "j.location",
        "j.description",
        "j.positionStatus",
        "j.jobType",
      ];

      const result = await paginateQuery({
        baseQuery,
        searchFields,
        params: { page, limit, search },
        orderBy: "o.createdAt DESC",
        baseParams: [organisationSiren],
      });

      const offers = result.data.map((offer) => ({
        ...offer,
        isExpired: Boolean(offer.isExpired),
      }));

      return {
        offers,
        total: result.pagination.total,
        totalPages: result.pagination.totalPages,
        currentPage: result.pagination.page,
        limit: result.pagination.limit,
        search,
        organisationSiren,
        showExpired,
      };
    } catch (error) {
      throw error;
    }
  },

  /**
   * Récupère une offre par son ID avec les informations de l'organisation
   * @param {number} id - id de l'offre
   * @returns {Promise<Object>} - l'offre avec les informations de l'organisation
   * @throws {Error} - Si l'offre n'existe pas
   */
  async getOfferById(id, publishedOnly = true) {
    try {
      const sqlQuery =
        `
      SELECT 
        j.id AS jobSheetId, 
        j.title, 
        j.positionStatus,
        j.manager,
        j.jobType,
        j.location, 
        j.workRhythm,
        j.salaryRangeMin,
        j.salaryRangeMax,
        j.description,
        j.organisationSiren,
        o.id AS offerId, 
        o.state,
        o.validityDate,
        o.indication,
        o.numberOfRequestedPieces,
        o.createdAt, 
        o.updatedAt,
        org.name AS organisationName,
        org.type AS organisationType,
        org.headOffice AS organisationHeadOffice
      FROM offers o
      LEFT JOIN job_sheets j ON o.jobSheetId = j.id
      LEFT JOIN organisations org ON j.organisationSiren = org.siren
      WHERE o.id = ?` + (publishedOnly ? " AND o.state = 'publiée'" : "");

      const [offerResult] = await pool.query(sqlQuery, [id]);

      if (publishedOnly)
        if (offerResult.length === 0) {
          throw new Error("Offer not found or not published");
        }

      return offerResult[0];
    } catch (error) {
      throw error;
    }
  },

  async createOffer(offerData) {
    const {
      jobSheetId,
      state,
      validityDate,
      indication,
      numberOfRequestedPieces,
    } = offerData;

    const requiredFields = [
      "jobSheetId",
      "state",
      "validityDate",
      "indication",
      "numberOfRequestedPieces",
    ];
    const missingFields = checkProperties(offerData, requiredFields);

    if (missingFields) {
      throw new Error(
        `Missing required field${missingFields.length > 1 ? "s" : ""}: ${listToString(missingFields)}`,
      );
    }

    try {
      await jobSheetService.jobSheetExists(jobSheetId);

      const [insertResult] = await pool.query(
        `INSERT INTO offers (jobSheetId, state, validityDate, indication, numberOfRequestedPieces) 
         VALUES (?, ?, ?, ?, ?)`,
        [jobSheetId, state, validityDate, indication, numberOfRequestedPieces],
      );

      return await this.getOfferById(insertResult.insertId, false);
    } catch (error) {
      throw error;
    }
  },

  async updateOffer(id, updateData) {
    if (Object.keys(updateData).length === 0) {
      throw new Error("No fields to update provided");
    }

    try {
      await this.offerExists(id);

      if (updateData.jobSheetId) {
        await jobSheetService.jobSheetExists(updateData.jobSheetId);
      }

      const updateFields = Object.keys(updateData).map((key) => `${key} = ?`);
      const queryParams = [...Object.values(updateData), id];

      const updateQuery = `
        UPDATE offers 
        SET ${updateFields.join(", ")} 
        WHERE id = ?
      `;

      await pool.query(updateQuery, queryParams);

      return this.getOfferById(id);
    } catch (error) {
      throw error;
    }
  },

  async deleteOffer(id) {
    try {
      await this.offerExists(id);
      await pool.query("DELETE FROM offers WHERE id = ?", [id]);
      return true;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Vérifie si une offre existe
   * @param {number} id - id de l'offre
   * @returns {Promise<organisation>} - l'offre si elle existe
   * @throws {Error} - Si l'offre n'existe pas
   */
  async offerExists(id) {
    try {
      // Ajout de la jointure avec organisations pour avoir les infos de l'organisation
      const [offerCheck] = await pool.query(
        `
        SELECT 
          j.id AS jobSheetId, 
          j.title, 
          j.positionStatus,
          j.manager,
          j.jobType,
          j.location, 
          j.workRhythm,
          j.salaryRangeMin,
          j.salaryRangeMax,
          j.description,
          j.organisationSiren,
          o.id AS offerId, 
          o.state,
          o.validityDate,
          o.indication,
          o.numberOfRequestedPieces,
          o.createdAt, 
          o.updatedAt,
          org.name AS organisationName,
          org.type AS organisationType
        FROM offers o
        LEFT JOIN job_sheets j ON o.jobSheetId = j.id
        LEFT JOIN organisations org ON j.organisationSiren = org.siren
        WHERE o.id = ?
      `,
        [id],
      );

      if (offerCheck.length === 0) {
        throw new Error("Offer not found");
      }

      return offerCheck[0];
    } catch (error) {
      throw error;
    }
  },
};

export { offerService };
