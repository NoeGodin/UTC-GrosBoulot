"use strict";

import { Router } from "express";
import { userService } from "../services/user.service.js";
import { configureTokenCookie } from "../utils/auth.js";
import { adminAuthMiddleware } from "../middlewares/auth.middleware.js";
import { emailService } from "../services/mail.service.js";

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

    const users = await userService.getAllUsers(page, limit, search);
    res.json(users);
  } catch (error) {
    console.error("Erreur dans la route des utilisateurs:", error);
    res.status(500).json({ message: "Erreur de base de données" });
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
    res.json(user);
  } catch (error) {
    const status = error.message.includes("non trouvé") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /user:
 *   post:
 *     summary: Créer un nouvel utilisateur
 *     tags: [Utilisateurs]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, firstName, lastName, mobile]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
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
 *       201:
 *         description: Utilisateur créé avec succès
 *       400:
 *         description: Champs requis manquants ou données invalides
 *       409:
 *         description: Utilisateur déjà existant
 */
router.post("/", async (req, res) => {
  try {
    const newUser = await userService.createUser(req.body);

    await emailService.sendInscriptionMail({
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      email: newUser.email,
    });
    const authResult = await userService.authenticate(newUser.email, req.body.password);
    if (authResult.success) {
      configureTokenCookie(res, authResult.token);
    }
    res.redirect(301, "/offer"); //offer controller will handle admin / recruiter redirection
      //TODO : find better redirection process
  } catch (error) {
    const status = error.message.includes("déjà existe") ? 409 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /user/{email}:
 *   put:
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
router.put("/:email", adminAuthMiddleware, async (req, res) => {
  try {
    const updatedUser = await userService.updateUser(
      req.params.email,
      req.body,
    );
    res.json(updatedUser);
  } catch (error) {
    const status = error.message.includes("non trouvé") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /user/{email}:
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
router.delete("/:email", adminAuthMiddleware, async (req, res) => {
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
 * /user/login:
 *   post:
 *     summary: Authentifier un utilisateur
 *     description: Authentifie un utilisateur avec ses identifiants (email et mot de passe), stocke un jeton JWT dans un cookie en cas de succès.
 *     tags: [Utilisateurs]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Adresse email de l'utilisateur
 *                 example: John@mail.com
 *               password:
 *                 type: string
 *                 format: password
 *                 description: Mot de passe de l'utilisateur
 *                 example: password123
 *     responses:
 *       200:
 *         description: Authentification réussie
 *         headers:
 *           Set-Cookie:
 *             schema:
 *               type: string
 *               example: accessToken=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...; HttpOnly; Secure; SameSite=Strict
 *       401:
 *         description: Échec de l'authentification
 *       500:
 *         description: Erreur serveur
 */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await userService.authenticate(email, password);

    if (result.success) {
      configureTokenCookie(res, result.token);
      res.redirect(301, "/offer"); //offer controller will handle admin / recruiter redirection
      //TODO : find better redirection process
    }
    return res
      .status(401)
      .json({ message: result.message || "Identifiants invalides" });
  } catch (error) {
    return res.status(500).json({ message: "Erreur serveur" });
  }
});

/**
 * @swagger
 * /user/logout:
 *   post:
 *     summary: Déconnecte l'utilisateur en effaçant le cookie d'authentification
 *     tags: [Utilisateurs]
 *     responses:
 *       200:
 *         description: Déconnexion réussie
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Déconnexion réussie
 */
router.post("/logout", (req, res) => {
  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

  return res.status(200).json({ message: "Déconnexion réussie" });
});

/**
 * @swagger
 * /user/{email}/promote-admin:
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
router.put("/:email/promote-admin", adminAuthMiddleware, async (req, res) => {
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
