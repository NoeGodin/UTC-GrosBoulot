"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";

const organisationService = {
  async getAllOrganisations(pool) {
    const client = await pool.connect();
    try {
      const result = await client.query("SELECT * FROM organisations");
      return result.rows;
    } finally {
      client.release();
    }
  },

  async getOrganisationBySiren(siren, pool) {
    const client = await pool.connect();
    try {
      const result = await client.query(
        "SELECT * FROM organisations WHERE siren = $1",
        [siren],
      );

      if (result.rows.length === 0) {
        throw new Error("Organisation not found");
      }

      return result.rows[0];
    } finally {
      client.release();
    }
  },

  async createOrganisation(organisationData, pool) {
    const { siren, name, type, headOffice } = organisationData;

    const requiredFields = ["siren", "name", "type", "headOffice"];
    const missingFields = checkProperties(organisationData, requiredFields);

    if (missingFields) {
      throw new Error(
        `Missing required field${missingFields.length > 1 ? "s" : ""}: ${listToString(missingFields)}`,
      );
    }

    const client = await pool.connect();
    try {
      // Check if organisation already exists
      const checkResult = await client.query(
        "SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = $1)",
        [siren],
      );

      if (checkResult.rows[0].exists) {
        throw new Error("Organisation already exists");
      }

      const insertResult = await client.query(
        "INSERT INTO organisations (siren, name, type, headOffice) VALUES ($1, $2, $3, $4) RETURNING *",
        [siren, name, type, headOffice],
      );

      return insertResult.rows[0];
    } finally {
      client.release();
    }
  },

  async updateOrganisation(siren, updateData, pool) {
    if (Object.keys(updateData).length === 0) {
      throw new Error("No fields to update provided");
    }

    const client = await pool.connect();
    try {
      // Check if organisation exists
      const checkResult = await client.query(
        "SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = $1)",
        [siren],
      );

      if (!checkResult.rows[0].exists) {
        throw new Error("Organisation not found");
      }

      // Build update query dynamically based on provided fields
      const updateFields = Object.entries(updateData).map(
        ([key, _], index) => `${key} = $${index + 1}`,
      );

      const queryParams = [...Object.values(updateData), siren];
      const updateQuery = `
        UPDATE organisations 
        SET ${updateFields.join(", ")} 
        WHERE siren = $${queryParams.length} 
        RETURNING *
      `;

      const result = await client.query(updateQuery, queryParams);
      return result.rows[0];
    } finally {
      client.release();
    }
  },

  async deleteOrganisation(siren, pool) {
    const client = await pool.connect();
    try {
      // Check if organisation exists
      const checkResult = await client.query(
        "SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = $1)",
        [siren],
      );

      if (!checkResult.rows[0].exists) {
        throw new Error("Organisation not found");
      }

      // Check if there are related job sheets
      const jobSheetCheck = await client.query(
        "SELECT EXISTS(SELECT 1 FROM job_sheets WHERE organisationSiren = $1)",
        [siren],
      );

      if (jobSheetCheck.rows[0].exists) {
        throw new Error(
          "Cannot delete organisation with associated job sheets. Delete job sheets first.",
        );
      }

      await client.query("DELETE FROM organisations WHERE siren = $1", [siren]);
      return true;
    } finally {
      client.release();
    }
  },
};

export { organisationService };
