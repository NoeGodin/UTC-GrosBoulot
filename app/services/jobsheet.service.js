"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";
import { pool } from "../db/db.js";
import { organisationService } from "./organisation.service.js";

const jobSheetService = {
  async getAllJobSheets() {
    try {
      const [jobSheets] = await pool.query("SELECT * FROM job_sheets");
      return jobSheets;
    } catch (error) {
      throw error;
    }
  },

  async getJobSheetById(id) {
    try {
      return await this.jobSheetExists(id);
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
      await organisationService.organisationExists(organisationSiren);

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

      return await this.getJobSheetById(insertResult.insertId);
    } catch (error) {
      throw error;
    }
  },

  async updateJobSheet(id, updateData) {
    if (Object.keys(updateData).length === 0) {
      throw new Error("No fields to update provided");
    }

    try {
      await this.jobSheetExists(id);

      if (updateData.organisationSiren) {
        await organisationService.organisationExists(
          updateData.organisationSiren,
        );
      }

      const updateFields = Object.keys(updateData).map((key) => `${key} = ?`);
      const queryParams = [...Object.values(updateData), id];

      const updateQuery = `
        UPDATE job_sheets 
        SET ${updateFields.join(", ")} 
        WHERE id = ?
      `;

      await pool.query(updateQuery, queryParams);

      return await this.getJobSheetById(id);
    } catch (error) {
      throw error;
    }
  },

  async deleteJobSheet(id) {
    try {
      await this.jobSheetExists(id);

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
  /**
   * Vérifie si une jobsheet existe
   * @param {number} id - id de la jobsheet
   * @returns {Promise<object>} - la jobsheet si elle existe
   * @throws {Error} - Si la jobsheet n'existe pas
   */
  async jobSheetExists(id) {
    try {
      const [jobSheet] = await pool.query(
        `SELECT * FROM job_sheets WHERE id = ?`,
        [id],
      );

      if (jobSheet.length === 0) {
        throw new Error("Job sheet not found");
      }

      return jobSheet[0];
    } catch (error) {
      throw error;
    }
  },

  /**
   * Récupère toutes les fiches de poste d'une organisation
   * @param {number} organisationSiren - SIREN de l'organisation
   * @returns {Promise<Array>} - Liste des fiches de poste
   * @throws {Error} - Si une erreur survient
   */
  async getJobSheetsByOrganisation(organisationSiren) {
    try {
      await organisationService.organisationExists(organisationSiren);

      const [jobSheets] = await pool.query(
        `SELECT j.*, o.name as organisationName
       FROM job_sheets j
       JOIN organisations o ON j.organisationSiren = o.siren
       WHERE j.organisationSiren = ?
       ORDER BY j.createdAt DESC`,
        [organisationSiren],
      );

      return jobSheets;
    } catch (error) {
      throw error;
    }
  },
};

export { jobSheetService };
