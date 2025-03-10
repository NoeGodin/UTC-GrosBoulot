"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";

const offerService = {
  async getAllOffers(pool) {
    const client = await pool.connect();
    try {
      const result = await client.query(`
        SELECT o.*, j.* 
        FROM offers o
        LEFT JOIN job_sheets j ON o.jobSheetId = j.id
      `);

      return result.rows.map((row) => {
        // Restructure the data to include job sheet info
        //dont change variable name, db is case insensitive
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
    } finally {
      client.release();
    }
  },

  async getOfferById(id, pool) {
    const client = await pool.connect();
    try {
      const result = await client.query(
        `
        SELECT o.*, j.* 
        FROM offers o
        LEFT JOIN job_sheets j ON o.jobSheetId = j.id
        WHERE o.id = $1
      `,
        [id],
      );

      if (result.rows.length === 0) {
        throw new Error("Offer not found");
      }

      const row = result.rows[0];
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
    } finally {
      client.release();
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

    const client = await pool.connect();
    try {
      // Check if job sheet exists
      const checkResult = await client.query(
        "SELECT EXISTS(SELECT 1 FROM job_sheets WHERE id = $1)",
        [jobSheetId],
      );

      if (!checkResult.rows[0].exists) {
        throw new Error("Job sheet not found");
      }

      const insertResult = await client.query(
        `INSERT INTO offers (jobSheetId, state, validityDate, indication, numberOfRequestedPieces) 
         VALUES ($1, $2, $3, $4, $5) 
         RETURNING id`,
        [jobSheetId, state, validityDate, indication, numberOfRequestedPieces],
      );

      const offerId = insertResult.rows[0].id;

      // Get the complete offer with job sheet info
      return this.getOfferById(offerId, pool);
    } finally {
      client.release();
    }
  },

  async updateOffer(id, updateData, pool) {
    if (Object.keys(updateData).length === 0) {
      throw new Error("No fields to update provided");
    }

    const client = await pool.connect();
    try {
      // Check if offer exists
      const checkResult = await client.query(
        "SELECT EXISTS(SELECT 1 FROM offers WHERE id = $1)",
        [id],
      );

      if (!checkResult.rows[0].exists) {
        throw new Error("Offer not found");
      }

      // Check if job sheet exists if provided
      if (updateData.jobSheetId) {
        const jobSheetCheck = await client.query(
          "SELECT EXISTS(SELECT 1 FROM job_sheets WHERE id = $1)",
          [updateData.jobSheetId],
        );

        if (!jobSheetCheck.rows[0].exists) {
          throw new Error("Job sheet not found");
        }
      }

      // Build update query dynamically based on provided fields
      const updateFields = Object.entries(updateData).map(
        ([key, _], index) => `${key} = $${index + 1}`,
      );

      const queryParams = [...Object.values(updateData), id];
      const updateQuery = `
        UPDATE offers 
        SET ${updateFields.join(", ")} 
        WHERE id = $${queryParams.length} 
        RETURNING *
      `;

      await client.query(updateQuery, queryParams);

      return this.getOfferById(id, pool);
    } finally {
      client.release();
    }
  },

  async deleteOffer(id, pool) {
    const client = await pool.connect();
    try {
      // Check if offer exists
      const checkResult = await client.query(
        "SELECT EXISTS(SELECT 1 FROM offers WHERE id = $1)",
        [id],
      );

      if (!checkResult.rows[0].exists) {
        throw new Error("Offer not found");
      }

      // Delete the offer
      await client.query("DELETE FROM offers WHERE id = $1", [id]);
      return true;
    } finally {
      client.release();
    }
  },
};

export { offerService };
