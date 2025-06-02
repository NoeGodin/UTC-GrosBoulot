"use strict";

import { Router } from "express";
import { userService } from "../services/user.service.js";
import {
  adminAuthMiddleware,
  authMiddleware,
} from "../middlewares/auth.middleware.js";
import { emailService } from "../services/mail.service.js";
import { standardHandleErrors } from "../utils/helpers.js";

const router = Router();

/**
 * @swagger
 * /user:
 *   get:
 *     summary: Récupère tous les utilisateurs
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Numéro de page
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Nombre d'éléments par page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Terme de recherche
 *     responses:
 *       200:
 *         description: Liste paginée des utilisateurs
 *       401:
 *         description: Non autorisé
 *       500:
 *         description: Erreur de base de données
 */
router.get("/", adminAuthMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const search = req.query.search || "";

    const result = await userService.getAllUsers(page, limit, search);
    res.render("016-BACKOFFICE-utilisateurs", {
      users: result.users || [],
      currentPage: result.currentPage,
      totalPages: result.totalPages,
      search: result.search,
      limit: limit,
    });
  } catch (error) {
    standardHandleErrors(res, error);
  }
});

/**
 * @swagger
 * /user/profile:
 *   get:
 *     summary: Affiche la page de profil de l'utilisateur connecté
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Page de profil de l'utilisateur
 *       401:
 *         description: Non autorisé
 */
router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const user = await userService.getUserByEmail(req.user.email);
    res.render("006-NORMAL-mon_compte", { user });
  } catch (error) {
    console.error("Erreur lors de l'affichage du profil:", error);
    res.status(500).render("006-NORMAL-mon_compte", {
      error: "Erreur lors du chargement du profil",
      user: req.user,
    });
  }
});

/**
 * Route pour mettre à jour le profil utilisateur depuis la vue
 */
router.post("/profile/update", authMiddleware, async (req, res) => {
  try {
    const { email } = req.user;

    const updatedUser = await userService.updateUser(email, {
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      mobile: req.body.mobile,
    });

    res.render("006-NORMAL-mon_compte", {
      user: updatedUser,
      success: "Profil mis à jour avec succès",
    });
  } catch (error) {
    console.error("Erreur lors de la mise à jour du profil:", error);

    const user = await userService.getUserByEmail(req.user.email);
    res.render("006-NORMAL-mon_compte", {
      user: user,
      error: "Erreur lors de la mise à jour du profil",
    });
  }
});

/**
 * @swagger
 * /user/{email}:
 *   get:
 *     summary: Récupère un utilisateur par son email
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *         description: Email de l'utilisateur
 *     responses:
 *       200:
 *         description: Détails de l'utilisateur
 *       401:
 *         description: Non autorisé
 *       404:
 *         description: Utilisateur non trouvé
 */
router.get("/:email", adminAuthMiddleware, async (req, res) => {
  try {
    const user = await userService.getUserByEmail(req.params.email);

    res.render("017-BACKOFFICE-details_users", {
      user: user
    });
  } catch (error) {
    standardHandleErrors(res, error);
  }
});

/**
 * @swagger
 * /user/{email}:
 *   post:
 *     summary: Met à jour un utilisateur existant
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *         description: Email de l'utilisateur à mettre à jour
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               mobile:
 *                 type: string
 *               recruiterOrganisationSiren:
 *                 type: integer
 *               isAdmin:
 *                 type: boolean
 *               status:
 *                 type: string
 *                 enum: ['active', 'inactive']
 *     responses:
 *       200:
 *         description: Utilisateur mis à jour avec succès
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Non autorisé
 *       404:
 *         description: Utilisateur non trouvé
 */
router.post("/:email", adminAuthMiddleware, async (req, res) => {
  try {
    const updatedUser = await userService.updateUser(
      req.params.email,
    {
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      mobile: req.body.mobile,
    });
    res.render("017-BACKOFFICE-details_users", { user: updatedUser });
  } catch (error) {
    standardHandleErrors(res, error);
  }
});

/**
 * @swagger
 * /user/delete/{email}:
 *   delete:
 *     summary: Supprime un utilisateur
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *         description: Email de l'utilisateur à supprimer
 *     responses:
 *       200:
 *         description: Utilisateur supprimé avec succès
 *       401:
 *         description: Non autorisé
 *       404:
 *         description: Utilisateur non trouvé
 */
router.post("/delete/:email/", adminAuthMiddleware, async (req, res) => {
  try {
    await userService.deleteUser(req.params.email);
    res.json({ message: "Utilisateur supprimé avec succès" });
  } catch (error) {
    const status = error.message.includes("non trouvé") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /user/promote-admin/{email}:
 *   put:
 *     summary: Promouvoir un utilisateur au rang d'administrateur (admin seulement)
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *         description: Email de l'utilisateur à promouvoir
 *     responses:
 *       200:
 *         description: Utilisateur promu administrateur avec succès
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Seuls les administrateurs peuvent effectuer cette action
 *       404:
 *         description: Utilisateur non trouvé
 */
router.post("/promote-admin/:email/", adminAuthMiddleware, async (req, res) => {
  try {
    console.log("We here boy")
    const { email } = req.params;

    const updatedUser = await userService.updateUser(email, {
      isAdmin: true,
    });
    await emailService.sendAdminRightValidatedMail({
      email: email,
    });
    res.json({
      message: "Utilisateur promu administrateur avec succès",
      user: updatedUser,
    });
  } catch (error) {
    const status = error.message.includes("non trouvé") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

export { router as userController };
