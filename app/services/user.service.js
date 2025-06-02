"use strict";

import { generateToken } from "../utils/auth.js";
import { pool } from "../db/db.js";
import { checkProperties, listToString } from "../utils/helpers.js";
import bcrypt from "bcryptjs";
import { paginateQuery } from "../utils/pagination.js";

const userService = {
  /**
   * Récupère tous les utilisateurs avec pagination et recherche
   * @param {number} page - Numéro de page
   * @param {number} limit - Nombre d'éléments par page
   * @param {string} search - Terme de recherche
   * @returns {Promise<Object>} Résultat paginé des utilisateurs
   */
  async getAllUsers(page = 1, limit = 10, search = "") {
    try {
      const baseQuery = `
      SELECT * FROM users
    `;

      const searchFields = ["email", "firstName", "lastName"];

      const result = await paginateQuery({
        baseQuery,
        searchFields,
        params: { page, limit, search },
        orderBy: "createdAt DESC",
      });

      return {
        users: result.data,
        total: result.pagination.total,
        totalPages: result.pagination.totalPages,
        currentPage: result.pagination.page,
        limit: result.pagination.limit,
        search,
      };
    } catch (error) {
      console.error("Erreur de récupération des utilisateurs :", error);
      throw error;
    }
  },

  /**
   * Authentifier un utilisateur
   * @param {string} email - Email de l'utilisateur
   * @param {string} password - Mot de passe de l'utilisateur
   * @returns {Promise<{success: boolean, token?: string, user?: object}>} Résultat de l'authentification
   */
  async authenticate(email, password) {
    try {
      const user = await userService.userExists(email);

      if (user.status !== "active") {
        return { success: false, message: "Compte inactif" };
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        return { success: false, message: "Mot de passe incorrect" };
      }

      const token = await generateToken(user);
      const {
        password: removedPassword,
        isAdmin,
        recruiterOrganisationSiren,
        ...userWithoutPassword
      } = user;
      return {
        success: true,
        token,
        user: userWithoutPassword,
        isAdmin: isAdmin,
        recruiterOrganisationSiren: recruiterOrganisationSiren,
      };
    } catch (error) {
      console.error("Erreur d'authentification :", error);
      throw error;
    }
  },

  /**
   * Créer un nouvel utilisateur
   * @param {object} userData - Données d'inscription de l'utilisateur
   * @returns {Promise<object>} Utilisateur créé
   */
  async createUser(userData) {
    const requiredFields = [
      "email",
      "password",
      "firstName",
      "lastName",
      "mobile",
    ];
    const missingFields = checkProperties(userData, requiredFields);

    if (missingFields) {
      throw new Error(
        `Champ${missingFields.length > 1 ? "s" : ""} requis manquant${missingFields.length > 1 ? "s" : ""} : ${listToString(missingFields)}`,
      );
    }

    try {
      await this.userExists(userData.email, true); //user existe pas

      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(userData.password, saltRounds);

      await pool.query(
        `INSERT INTO users 
        (email, password, firstName, lastName, mobile, recruiterOrganisationSiren, isAdmin, status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userData.email,
          hashedPassword,
          userData.firstName,
          userData.lastName,
          userData.mobile,
          userData.recruiterOrganisationSiren || null,
          userData.isAdmin || false,
          userData.status || "active",
        ],
      );

      return await this.getUserByEmail(userData.email);
    } catch (error) {
      console.error("Erreur de création d'utilisateur :", error);
      throw error;
    }
  },

  /**
   * Récupérer un utilisateur par son email
   * @param {string} email - Email de l'utilisateur
   * @returns {Promise<object>} Détails de l'utilisateur
   */
  async getUserByEmail(email) {
    try {
      return await this.userExists(email);
    } catch (error) {
      console.error("Erreur de récupération de l'utilisateur :", error);
      throw error;
    }
  },

  /**
   * Mettre à jour les détails d'un utilisateur
   * @param {string} email - Email de l'utilisateur
   * @param {object} updateData - Champs à mettre à jour
   * @returns {Promise<object>} Utilisateur mis à jour
   */
  async updateUser(email, updateData) {
    if (Object.keys(updateData).length === 0) {
      throw new Error("Aucun champ à mettre à jour");
    }

    try {
      await this.userExists(email);

      const updateFields = Object.keys(updateData).map((key) => `${key} = ?`);
      const queryParams = [...Object.values(updateData), email];

      const updateQuery = `
        UPDATE users 
        SET ${updateFields.join(", ")} 
        WHERE email = ?
      `;

      await pool.query(updateQuery, queryParams);
      return this.getUserByEmail(email);
    } catch (error) {
      console.error("Erreur de mise à jour de l'utilisateur :", error);
      throw error;
    }
  },

  /**
   * Supprimer un utilisateur
   * @param {string} email - Email de l'utilisateur
   * @returns {Promise<boolean>} Succès de la suppression
   */
  async deleteUser(email) {
    try {
      await userService.userExists(email);
      await pool.query("DELETE FROM users WHERE email = ?", [email]);
      return true;
    } catch (error) {
      console.error("Erreur de suppression de l'utilisateur :", error);
      throw error;
    }
  },

  /**
   * Vérifie si un utilisateur existe
   * @param {string} email - Email de l'utilisateur
   * @param {boolean} [inverseLogic=false] - Si true, lance une erreur si l'user existe déjà
   * @returns {Promise<user>} - l'utilisateur s'il existe
   * @throws {Error} - Si throwError est true et que l'utilisateur n'existe pas
   */
  async userExists(email, inverseLogic = false) {
    try {
      const [userCheck] = await pool.query(
        "SELECT * FROM users WHERE email = ?",
        [email],
      );
      if (userCheck.length === 0 && !inverseLogic) {
        throw new Error("User not found");
      }
      if (userCheck.length > 0 && inverseLogic) {
        throw new Error("User already exists");
      }
      return inverseLogic ? null : userCheck[0];
    } catch (error) {
      throw error;
    }
  },
};

export { userService };
