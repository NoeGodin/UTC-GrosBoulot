"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";
import { pool } from "../db/db.js";

const organisationService = {
  async getAllOrganisations() {
    try {
      const [result] = await pool.query("SELECT * FROM organisations");
      return result;
    } catch (error) {
      throw error;
    }
  },

  async getOrganisationBySiren(siren) {
    try {
      return await this.organisationExists(siren);
    } catch (error) {
      throw error;
    }
  },

  async createOrganisation(organisationData) {
    const { siren, name, type, headOffice } = organisationData;

    const requiredFields = ["siren", "name", "type", "headOffice"];
    const missingFields = checkProperties(organisationData, requiredFields);

    if (missingFields) {
      throw new Error(
        `Missing required field${missingFields.length > 1 ? "s" : ""}: ${listToString(missingFields)}`,
      );
    }

    try {
      await this.organisationExists(siren, true);

      await pool.query(
        "INSERT INTO organisations (siren, name, type, headOffice) VALUES (?, ?, ?, ?)",
        [siren, name, type, headOffice],
      );

      return await this.getOrganisationBySiren(siren);
    } catch (error) {
      throw error;
    }
  },

  async updateOrganisation(siren, updateData) {
    if (Object.keys(updateData).length === 0) {
      throw new Error("No fields to update provided");
    }

    try {
      await this.organisationExists(siren);

      const updateFields = Object.keys(updateData).map((key) => `${key} = ?`);
      const queryParams = [...Object.values(updateData), siren];

      const updateQuery = `
        UPDATE organisations 
        SET ${updateFields.join(", ")} 
        WHERE siren = ?
      `;

      await pool.query(updateQuery, queryParams);
      return await this.getOrganisationBySiren(siren);
    } catch (error) {
      throw error;
    }
  },

  async deleteOrganisation(siren) {
    try {
      await this.organisationExists(siren);

      const [jobSheetCheck] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM job_sheets WHERE organisationSiren = ?) as exists_value",
        [siren],
      );

      if (jobSheetCheck[0].exists_value) {
        throw new Error(
          "Cannot delete organisation with associated job sheets. Delete job sheets first.",
        );
      }

      await pool.query("DELETE FROM organisations WHERE siren = ?", [siren]);
      return true;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Vérifie si une organisation existe
   * @param {string} siren - Siren de l'organisation
   * @param {boolean} [inverseLogic=false] - Si true, lance une erreur si l'organisation existe déjà
   * @returns {Promise<organisation|null>} - l'organisation si elle existe (et inverseLogic=false) ou null (si inverseLogic=true et l'organisation n'existe pas)
   * @throws {Error} - Si l'organisation n'existe pas (et inverseLogic=false) ou si elle existe déjà (et inverseLogic=true)
   */
  async organisationExists(siren, inverseLogic = false) {
    try {
      const [orgCheck] = await pool.query(
        "SELECT * FROM organisations WHERE siren = ?",
        [siren],
      );

      if (orgCheck.length === 0 && !inverseLogic) {
        throw new Error("Organisation not found");
      }

      if (orgCheck.length > 0 && inverseLogic) {
        throw new Error("Organisation already exists");
      }

      return inverseLogic ? null : orgCheck[0];
    } catch (error) {
      throw error;
    }
  },
};

export { organisationService };
