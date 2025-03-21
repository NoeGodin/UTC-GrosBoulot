"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";

const offerService = {
  async getAllOffers(pool) {
    try {
      const [result] = await pool.query(`
        SELECT o.*, j.* 
        FROM offers o
        LEFT JOIN job_sheets j ON o.jobSheetId = j.id
      `);

      return result.map((row) => {
        const jobSheet = row.jobsheetid
          ? {
              id: row.jobsheetid,
              organisationSiren: row.organisationsiren,
              title: row.title,
              positionStatus: row.positionstatus,
              manager: row.manager,
              jobType: row.jobtype,
              location: row.location,
              workRhythm: row.workrhythm,
              salaryRangeMin: row.salaryrangemin,
              salaryRangeMax: row.salaryrangemax,
              description: row.description,
            }
          : null;

        return {
          id: row.id,
          jobSheet,
          state: row.state,
          validityDate: row.validitydate,
          indication: row.indication,
          numberOfRequestedPieces: row.numberofrequestedpieces,
        };
      });
    } catch (error) {
      throw error;
    }
  },

  async getOfferById(id, pool) {
    try {
      const [result] = await pool.query(
        `
        SELECT o.*, j.* 
        FROM offers o
        LEFT JOIN job_sheets j ON o.jobSheetId = j.id
        WHERE o.id = ?
      `,
        [id],
      );

      if (result.length === 0) {
        throw new Error("Offer not found");
      }

      const row = result[0];
      const jobSheet = row.jobsheetid
        ? {
            id: row.jobsheetid,
            organisationSiren: row.organisationsiren,
            title: row.title,
            positionStatus: row.positionstatus,
            manager: row.manager,
            jobType: row.jobtype,
            location: row.location,
            workRhythm: row.workrhythm,
            salaryRangeMin: row.salaryrangemin,
            salaryRangeMax: row.salaryrangemax,
            description: row.description,
          }
        : null;

      return {
        id: row.id,
        jobSheet,
        state: row.state,
        validityDate: row.validitydate,
        indication: row.indication,
        numberOfRequestedPieces: row.numberofrequestedpieces,
      };
    } catch (error) {
      throw error;
    }
  },

  async createOffer(offerData, pool) {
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

      return this.getOfferById(offerId, pool);
    } catch (error) {
      throw error;
    }
  },

  async updateOffer(id, updateData, pool) {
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

      return this.getOfferById(id, pool);
    } catch (error) {
      throw error;
    }
  },

  async deleteOffer(id, pool) {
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
