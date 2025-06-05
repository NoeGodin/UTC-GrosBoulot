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
 *     summary: Récupère tous les utilisateurs (Page d'administration)
 *     description: Affiche la page de gestion des utilisateurs avec pagination et recherche
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Numéro de page pour la pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 5
 *           minimum: 1
 *           maximum: 100
 *         description: Nombre d'utilisateurs par page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Terme de recherche pour filtrer les utilisateurs
 *     responses:
 *       200:
 *         description: Page d'administration des utilisateurs rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Droits administrateur requis
 *       500:
 *         description: Erreur interne du serveur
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
 *     description: Rendu de la page de profil personnel de l'utilisateur authentifié
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Page de profil rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       500:
 *         description: Erreur lors du chargement du profil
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
 * @swagger
 * /user/profile/update:
 *   post:
 *     summary: Met à jour le profil de l'utilisateur connecté
 *     description: Permet à un utilisateur de mettre à jour ses informations personnelles
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *                 description: Prénom de l'utilisateur
 *               lastName:
 *                 type: string
 *                 description: Nom de famille de l'utilisateur
 *               mobile:
 *                 type: string
 *                 description: Numéro de téléphone mobile
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *                 description: Prénom de l'utilisateur
 *               lastName:
 *                 type: string
 *                 description: Nom de famille de l'utilisateur
 *               mobile:
 *                 type: string
 *                 description: Numéro de téléphone mobile
 *     responses:
 *       200:
 *         description: Profil mis à jour avec succès - Page rendue avec message de confirmation
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Non autorisé - Authentification requise
 *       500:
 *         description: Erreur lors de la mise à jour du profil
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
 *     summary: Récupère les détails d'un utilisateur par email (Administration)
 *     description: Affiche la page de détails d'un utilisateur spécifique pour les administrateurs
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Email de l'utilisateur à récupérer
 *     responses:
 *       200:
 *         description: Page de détails de l'utilisateur rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Droits administrateur requis
 *       404:
 *         description: Utilisateur non trouvé
 *       500:
 *         description: Erreur interne du serveur
 *   post:
 *     summary: Met à jour un utilisateur existant (Administration)
 *     description: Permet aux administrateurs de modifier les informations d'un utilisateur
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Email de l'utilisateur à mettre à jour
 *     requestBody:
 *       required: true
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *                 description: Prénom de l'utilisateur
 *               lastName:
 *                 type: string
 *                 description: Nom de famille de l'utilisateur
 *               mobile:
 *                 type: string
 *                 description: Numéro de téléphone mobile
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *                 description: Prénom de l'utilisateur
 *               lastName:
 *                 type: string
 *                 description: Nom de famille de l'utilisateur
 *               mobile:
 *                 type: string
 *                 description: Numéro de téléphone mobile
 *     responses:
 *       200:
 *         description: Utilisateur mis à jour avec succès - Page rendue avec les nouvelles données
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Droits administrateur requis
 *       404:
 *         description: Utilisateur non trouvé
 *       500:
 *         description: Erreur interne du serveur
 */
router.get("/:email", adminAuthMiddleware, async (req, res) => {
  try {
    const user = await userService.getUserByEmail(req.params.email);

    res.render("017-BACKOFFICE-details_users", {
      user: user,
    });
  } catch (error) {
    standardHandleErrors(res, error);
  }
});

router.post("/:email", adminAuthMiddleware, async (req, res) => {
  try {
    const updatedUser = await userService.updateUser(req.params.email, {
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
 *   post:
 *     summary: Supprime un utilisateur (Administration)
 *     description: Supprime définitivement un utilisateur du système
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Email de l'utilisateur à supprimer
 *     responses:
 *       200:
 *         description: Utilisateur supprimé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Utilisateur supprimé avec succès"
 *       401:
 *         description: Non autorisé - Authentification requise
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Accès interdit - Droits administrateur requis
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Utilisateur non trouvé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       500:
 *         description: Erreur interne du serveur
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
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
 *   post:
 *     summary: Promouvoir un utilisateur au rang d'administrateur
 *     description: Accorde les droits administrateur à un utilisateur et envoie un email de confirmation
 *     tags: [Utilisateurs]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Email de l'utilisateur à promouvoir administrateur
 *     responses:
 *       200:
 *         description: Utilisateur promu administrateur avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Utilisateur promu administrateur avec succès"
 *                 user:
 *                   type: object
 *                   properties:
 *                     email:
 *                       type: string
 *                       format: email
 *                     firstName:
 *                       type: string
 *                     lastName:
 *                       type: string
 *                     mobile:
 *                       type: string
 *                     isAdmin:
 *                       type: boolean
 *                     status:
 *                       type: string
 *                       enum: ['active', 'inactive']
 *                     recruiterOrganisationSiren:
 *                       type: integer
 *       400:
 *         description: Données invalides ou erreur lors de la promotion
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Accès interdit - Droits administrateur requis
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Utilisateur non trouvé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       500:
 *         description: Erreur lors de l'envoi de l'email de confirmation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
router.post("/promote-admin/:email/", adminAuthMiddleware, async (req, res) => {
  try {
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
