"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";

const jobSheetService = {
  async getAllJobSheets(pool) {
    const client = await pool.connect();
    try {
      const result = await client.query("SELECT * FROM job_sheets");
      return Promise.all(
        result.rows.map(async (row) => {
          const offersResult = await client.query(
            "SELECT * FROM offers WHERE jobSheetId = $1",
            [row.id],
          );

          return {
            ...row,
            offers: offersResult.rows,
          };
        }),
      );
    } finally {
      client.release();
    }
  },

  async getJobSheetById(id, pool) {
    const client = await pool.connect();
    try {
      const result = await client.query(
        "SELECT * FROM job_sheets WHERE id = $1",
        [id],
      );

      if (result.rows.length === 0) {
        throw new Error("Job sheet not found");
      }

      const offersResult = await client.query(
        "SELECT * FROM offers WHERE jobSheetId = $1",
        [id],
      );

      return {
        ...result.rows[0],
        offers: offersResult.rows,
      };
    } finally {
      client.release();
    }
  },

  async createJobSheet(jobSheetData, pool) {
    const {
      organisationSiren,
      title,
      positionStatus,
      manager,
      jobType,
      location,
      workRhythm,
      salaryRangeMin,
      salaryRangeMax,
      description,
    } = jobSheetData;

    const requiredFields = [
      "organisationSiren",
      "title",
      "positionStatus",
      "manager",
      "jobType",
      "location",
      "workRhythm",
      "salaryRangeMin",
      "salaryRangeMax",
      "description",
    ];

    const missingFields = checkProperties(jobSheetData, requiredFields);
    if (missingFields) {
      throw new Error(
        `Missing required field${missingFields.length > 1 ? "s" : ""}: ${listToString(missingFields)}`,
      );
    }

    const client = await pool.connect();
    try {
      // Check if organisation exists
      const checkResult = await client.query(
        "SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = $1)",
        [organisationSiren],
      );

      if (!checkResult.rows[0].exists) {
        throw new Error("Organisation not found");
      }

      const insertResult = await client.query(
        `INSERT INTO job_sheets (
          organisationSiren, title, positionStatus, manager, jobType, 
          location, workRhythm, salaryRangeMin, salaryRangeMax, description
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
        [
          organisationSiren,
          title,
          positionStatus,
          manager,
          jobType,
          location,
          workRhythm,
          salaryRangeMin,
          salaryRangeMax,
          description,
        ],
      );

      return { ...insertResult.rows[0], offers: [] };
    } finally {
      client.release();
    }
  },

  async updateJobSheet(id, updateData, pool) {
    if (Object.keys(updateData).length === 0) {
      throw new Error("No fields to update provided");
    }

    const client = await pool.connect();
    try {
      // Check if job sheet exists
      const checkResult = await client.query(
        "SELECT EXISTS(SELECT 1 FROM job_sheets WHERE id = $1)",
        [id],
      );

      if (!checkResult.rows[0].exists) {
        throw new Error("Job sheet not found");
      }

      // Check if organisation exists if provided
      if (updateData.organisationSiren) {
        const orgCheck = await client.query(
          "SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = $1)",
          [updateData.organisationSiren],
        );

        if (!orgCheck.rows[0].exists) {
          throw new Error("Organisation not found");
        }
      }

      // Build update query dynamically based on provided fields
      const updateFields = Object.entries(updateData).map(
        ([key, _], index) => `${key} = $${index + 1}`,
      );

      const queryParams = [...Object.values(updateData), id];
      const updateQuery = `
        UPDATE job_sheets 
        SET ${updateFields.join(", ")} 
        WHERE id = $${queryParams.length} 
        RETURNING *
      `;

      const result = await client.query(updateQuery, queryParams);
      const offersResult = await client.query(
        "SELECT * FROM offers WHERE jobSheetId = $1",
        [id],
      );

      return {
        ...result.rows[0],
        offers: offersResult.rows,
      };
    } finally {
      client.release();
    }
  },

  async deleteJobSheet(id, pool) {
    const client = await pool.connect();
    try {
      // Check if job sheet exists
      const checkResult = await client.query(
        "SELECT EXISTS(SELECT 1 FROM job_sheets WHERE id = $1)",
        [id],
      );

      if (!checkResult.rows[0].exists) {
        throw new Error("Job sheet not found");
      }

      // Check if there are related offers
      const offersCheck = await client.query(
        "SELECT EXISTS(SELECT 1 FROM offers WHERE jobSheetId = $1)",
        [id],
      );

      if (offersCheck.rows[0].exists) {
        throw new Error(
          "Cannot delete job sheet with associated offers. Delete offers first.",
        );
      }

      await client.query("DELETE FROM job_sheets WHERE id = $1", [id]);
      return true;
    } finally {
      client.release();
    }
  },
};

export { jobSheetService };
