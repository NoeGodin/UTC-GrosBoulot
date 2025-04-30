"use strict";

import { checkProperties, listToString } from "../utils/helpers.js";
import { pool } from "../db/db.js";
import fs from "fs/promises";

const attachmentService = {
  /**
   * Récupère les pièces jointes par utilisateur et offre
   * @param {string} email - Email de l'utilisateur
   * @param {number} offerId - ID de l'offre
   * @returns {Array} Liste des pièces jointes
   */
  async getAttachmentsByUserAndOffer(email, offerId) {
    try {
      // user existe ?
      const [userCheck] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM users WHERE email = ?) as exists_value",
        [email],
      );

      if (!userCheck[0].exists_value) {
        throw new Error("User not found");
      }

      // offre existe ?
      const [offerCheck] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM offers WHERE id = ?) as exists_value",
        [offerId],
      );

      if (!offerCheck[0].exists_value) {
        throw new Error("Offer not found");
      }

      // Récupérer les pièces jointes
      const [attachments] = await pool.query(
        "SELECT * FROM attachements WHERE emailUser = ? AND offerId = ?",
        [email, offerId],
      );

      return attachments;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Vérifie si un recruteur est autorisé à accéder aux pièces jointes d'une offre
   * @param {string} recruiterEmail - Email du recruteur
   * @param {number} offerId - ID de l'offre
   * @returns {boolean} Autorisation d'accès
   */
  async isRecruiterAuthorizedForOffer(recruiterEmail, offerId) {
    try {
      // Vérifier si l'utilisateur est un recruteur et s'il appartient à l'organisation qui a posté l'offre
      const [result] = await pool.query(
        `
        SELECT EXISTS(
          SELECT 1 
          FROM users u
          JOIN job_sheets j ON u.recruiterOrganisationSiren = j.organisationSiren
          JOIN offers o ON j.id = o.jobSheetId
          WHERE u.email = ? AND o.id = ?
        ) as is_authorized
      `,
        [recruiterEmail, offerId],
      );

      return result[0].is_authorized === 1;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Vérifie si une candidature existe entre un utilisateur et une offre
   * @param {string} email - Email de l'utilisateur
   * @param {number} offerId - ID de l'offre
   * @returns {boolean} Existe ou non
   */
  async candidacyExists(email, offerId) {
    try {
      const [result] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM candidacies WHERE email = ? AND offerId = ?) as exists_value",
        [email, offerId],
      );

      return result[0].exists_value === 1;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Récupère une pièce jointe par son ID
   * @param {number} id - ID de la pièce jointe
   * @returns {Object} Détails de la pièce jointe
   */
  async getAttachmentById(id) {
    try {
      const [attachments] = await pool.query(
        "SELECT * FROM attachements WHERE id = ?",
        [id],
      );

      if (attachments.length === 0) {
        throw new Error("Attachment not found");
      }

      return attachments[0];
    } catch (error) {
      throw error;
    }
  },

  /**
   * Crée une nouvelle pièce jointe
   * @param {Object} attachmentData - Données de la pièce jointe
   * @param {Object} file - Fichier téléchargé
   * @returns {Object} Pièce jointe créée
   */
  async createAttachment(attachmentData, file) {
    const { emailUser, offerId } = attachmentData;

    const requiredFields = ["emailUser", "offerId"];

    const missingFields = checkProperties(attachmentData, requiredFields);
    if (missingFields) {
      throw new Error(
        `Missing required field${missingFields.length > 1 ? "s" : ""}: ${listToString(missingFields)}`,
      );
    }

    if (!file) {
      throw new Error("No file uploaded");
    }

    try {
      // utilisateur existe ?
      const [userCheck] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM users WHERE email = ?) as exists_value",
        [emailUser],
      );

      if (!userCheck[0].exists_value) {
        throw new Error("User not found");
      }

      // offre existe ?
      const [offerCheck] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM offers WHERE id = ?) as exists_value",
        [offerId],
      );

      if (!offerCheck[0].exists_value) {
        throw new Error("Offer not found");
      }

      // candidature existe ?
      const candidacyExist = await this.candidacyExists(emailUser, offerId);
      if (!candidacyExist) {
        throw new Error(
          "Candidacy not found. You must apply to the offer before adding attachments",
        );
      }

      const filePath = file.path;

      const [result] = await pool.query(
        "INSERT INTO attachements (emailUser, offerId, path, name) VALUES (?, ?, ?, ?)",
        [emailUser, offerId, filePath, file.originalname],
      );

      const [newAttachment] = await pool.query(
        "SELECT * FROM attachements WHERE id = ?",
        [result.insertId],
      );

      return newAttachment[0];
    } catch (error) {
      // supprimer file en cas erreur
      if (file && file.path) {
        try {
          await fs.unlink(file.path);
        } catch (deleteError) {
          console.error("Failed to delete file after error:", deleteError);
        }
      }
      throw error;
    }
  },

  /**
   * Supprime une pièce jointe
   * @param {number} id - ID de la pièce jointe
   * @returns {boolean} Succès de la suppression
   */
  async deleteAttachment(id) {
    try {
      const attachment = await this.getAttachmentById(id);

      try {
        await fs.unlink(attachment.path);
      } catch (deleteError) {
        console.warn(
          "File not found on disk, continuing with database deletion:",
          deleteError,
        );
      }

      await pool.query("DELETE FROM attachements WHERE id = ?", [id]);

      return true;
    } catch (error) {
      throw error;
    }
  },

  /**
   * Vérifie si un utilisateur est propriétaire d'une pièce jointe
   * @param {string} email - Email de l'utilisateur
   * @param {number} attachmentId - ID de la pièce jointe
   * @returns {boolean} Est propriétaire ou non
   */
  async isAttachmentOwner(email, attachmentId) {
    try {
      const [result] = await pool.query(
        "SELECT EXISTS(SELECT 1 FROM attachements WHERE id = ? AND emailUser = ?) as is_owner",
        [attachmentId, email],
      );

      return result[0].is_owner === 1;
    } catch (error) {
      throw error;
    }
  },
};

export { attachmentService };
