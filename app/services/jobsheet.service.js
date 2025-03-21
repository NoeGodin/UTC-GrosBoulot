"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";
import { pool } from "../db/db.js";

const jobSheetService = {
  async getAllJobSheets() {
    try {
      const [jobSheets] = await pool.query("SELECT * FROM job_sheets");

      const jobSheetsWithOffers = await Promise.all(
        jobSheets.map(async (row) => {
          const [offers] = await pool.query(
            "SELECT * FROM offers WHERE jobSheetId = ?",
            [row.id],
          );

          return {
            ...row,
            offers: offers,
          };
        }),
      );

      return jobSheetsWithOffers;
    } catch (error) {
      throw error;
    }
  },

  async getJobSheetById(id) {
    try {
      const [result] = await pool.query(
        "SELECT * FROM job_sheets WHERE id = ?",
        [id],
      );

      if (result.length === 0) {
        throw new Error("Job sheet not found");
      }

      const [offers] = await pool.query(
        "SELECT * FROM offers WHERE jobSheetId = ?",
        [id],
      );

      return {
        ...result[0],
        offers: offers,
      };
    } catch (error) {
      throw error;
    }
  },

  async createJobSheet(jobSheetData) {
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

    try {
      const [checkResult] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = ?) as exists_value",
        [organisationSiren],
      );

      if (!checkResult[0].exists_value) {
        throw new Error("Organisation not found");
      }

      const [insertResult] = await pool.query(
        `INSERT INTO job_sheets (
          organisationSiren, title, positionStatus, manager, jobType, 
          location, workRhythm, salaryRangeMin, salaryRangeMax, description
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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

      const [newJob] = await pool.query(
        "SELECT * FROM job_sheets WHERE id = ?",
        [insertResult.insertId],
      );

      return { ...newJob[0], offers: [] };
    } catch (error) {
      throw error;
    }
  },

  async updateJobSheet(id, updateData) {
    if (Object.keys(updateData).length === 0) {
      throw new Error("No fields to update provided");
    }

    try {
      const [checkResult] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM job_sheets WHERE id = ?) as exists_value",
        [id],
      );

      if (!checkResult[0].exists_value) {
        throw new Error("Job sheet not found");
      }

      if (updateData.organisationSiren) {
        const [orgCheck] = await pool.query(
          "SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = ?) as exists_value",
          [updateData.organisationSiren],
        );

        if (!orgCheck[0].exists_value) {
          throw new Error("Organisation not found");
        }
      }

      const updateFields = Object.keys(updateData).map((key) => `${key} = ?`);
      const queryParams = [...Object.values(updateData), id];

      const updateQuery = `
        UPDATE job_sheets 
        SET ${updateFields.join(", ")} 
        WHERE id = ?
      `;

      await pool.query(updateQuery, queryParams);

      const [result] = await pool.query(
        "SELECT * FROM job_sheets WHERE id = ?",
        [id],
      );

      const [offers] = await pool.query(
        "SELECT * FROM offers WHERE jobSheetId = ?",
        [id],
      );

      return {
        ...result[0],
        offers: offers,
      };
    } catch (error) {
      throw error;
    }
  },

  async deleteJobSheet(id) {
    try {
      const [checkResult] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM job_sheets WHERE id = ?) as exists_value",
        [id],
      );

      if (!checkResult[0].exists_value) {
        throw new Error("Job sheet not found");
      }

      const [offersCheck] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM offers WHERE jobSheetId = ?) as exists_value",
        [id],
      );

      if (offersCheck[0].exists_value) {
        throw new Error(
          "Cannot delete job sheet with associated offers. Delete offers first.",
        );
      }

      await pool.query("DELETE FROM job_sheets WHERE id = ?", [id]);
      return true;
    } catch (error) {
      throw error;
    }
  },
};

export { jobSheetService };
