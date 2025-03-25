"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";
import { pool } from "../db/db.js";

const organisationService = {
  async getAllOrganisations() {
    try {
      const [result] = await pool.query("SELECT * FROM organisations");
      return result;
    } catch (error) {
      console.log(error);
      throw error;
    }
  },

  async getOrganisationBySiren(siren) {
    try {
      const [result] = await pool.query(
        "SELECT * FROM organisations WHERE siren = ?",
        [siren],
      );

      if (result.length === 0) {
        throw new Error("Organisation not found");
      }

      return result[0];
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
      const [checkResult] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = ?) as exists_value",
        [siren],
      );

      if (checkResult[0].exists_value) {
        throw new Error("Organisation already exists");
      }

      const [insertResult] = await pool.query(
        "INSERT INTO organisations (siren, name, type, headOffice) VALUES (?, ?, ?, ?)",
        [siren, name, type, headOffice],
      );

      return this.getOrganisationBySiren(siren);
    } catch (error) {
      throw error;
    }
  },

  async updateOrganisation(siren, updateData) {
    if (Object.keys(updateData).length === 0) {
      throw new Error("No fields to update provided");
    }

    try {
      const [checkResult] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = ?) as exists_value",
        [siren],
      );

      if (!checkResult[0].exists_value) {
        throw new Error("Organisation not found");
      }

      const updateFields = Object.keys(updateData).map((key) => `${key} = ?`);
      const queryParams = [...Object.values(updateData), siren];

      const updateQuery = `
        UPDATE organisations 
        SET ${updateFields.join(", ")} 
        WHERE siren = ?
      `;

      await pool.query(updateQuery, queryParams);

      return this.getOrganisationBySiren(siren);
    } catch (error) {
      throw error;
    }
  },

  async deleteOrganisation(siren) {
    try {
      const [checkResult] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = ?) as exists_value",
        [siren],
      );

      if (!checkResult[0].exists_value) {
        throw new Error("Organisation not found");
      }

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
};

export { organisationService };
