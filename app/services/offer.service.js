"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";
import { pool } from "../db/db.js";

const offerService = {
  async getAllOffers(page = 1, limit = 10, search = "") {
    try {
      let whereClause = "";
      let searchParams = [];

      if (search && search.trim() !== "") {
        whereClause = `
      WHERE 
        j.title LIKE ? OR 
        j.location LIKE ? OR
        j.description LIKE ?
      `;
        const searchTerm = `%${search}%`;
        searchParams = [searchTerm, searchTerm, searchTerm];
      }

      const offset = (page - 1) * limit;

      const [offers] = await pool.query(
        `
      SELECT j.*, o.*
      FROM offers o 
      LEFT JOIN job_sheets j ON o.jobSheetId = j.id
      ${whereClause}
      ORDER BY o.createdAt DESC
      LIMIT ? OFFSET ?
      `,
        [...searchParams, limit, offset],
      );

      const [countResult] = await pool.query(
        `
      SELECT COUNT(*) as total
      FROM offers o 
      LEFT JOIN job_sheets j ON o.jobSheetId = j.id
      ${whereClause}
      `,
        searchParams,
      );

      const total = countResult[0].total;
      const totalPages = Math.ceil(total / limit);

      return {
        offers,
        total,
        totalPages,
        currentPage: page,
        limit,
        search,
      };
    } catch (error) {
      throw error;
    }
  },

  async getOfferById(id) {
    try {
      const [result] = await pool.query(
        `
        SELECT j.*, o.*
        FROM offers o
        LEFT JOIN job_sheets j ON o.jobSheetId = j.id
        WHERE o.id = ?
      `,
        [id],
      );

      if (result.length === 0) {
        throw new Error("Offer not found");
      }
      return result[0];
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
      const [checkResult] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM job_sheets WHERE id = ?) as exists_value",
        [jobSheetId],
      );

      if (!checkResult[0].exists_value) {
        throw new Error("Job sheet not found");
      }

      const [insertResult] = await pool.query(
        `INSERT INTO offers (jobSheetId, state, validityDate, indication, numberOfRequestedPieces) 
         VALUES (?, ?, ?, ?, ?)`,
        [jobSheetId, state, validityDate, indication, numberOfRequestedPieces],
      );

      const offerId = insertResult.insertId;

      return this.getOfferById(offerId);
    } catch (error) {
      throw error;
    }
  },

  async updateOffer(id, updateData) {
    if (Object.keys(updateData).length === 0) {
      throw new Error("No fields to update provided");
    }

    try {
      const [checkResult] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM offers WHERE id = ?) as exists_value",
        [id],
      );

      if (!checkResult[0].exists_value) {
        throw new Error("Offer not found");
      }

      if (updateData.jobSheetId) {
        const [jobSheetCheck] = await pool.query(
          "SELECT EXISTS(SELECT 1 FROM job_sheets WHERE id = ?) as exists_value",
          [updateData.jobSheetId],
        );

        if (!jobSheetCheck[0].exists_value) {
          throw new Error("Job sheet not found");
        }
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
      const [checkResult] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM offers WHERE id = ?) as exists_value",
        [id],
      );

      if (!checkResult[0].exists_value) {
        throw new Error("Offer not found");
      }

      await pool.query("DELETE FROM offers WHERE id = ?", [id]);
      return true;
    } catch (error) {
      throw error;
    }
  },
};

export { offerService };
