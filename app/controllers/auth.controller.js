import express from "express";
import { userService } from "../services/user.service.js";
import { configureTokenCookie, deleteTokenCookie } from "../utils/auth.js";
import { emailService } from "../services/mail.service.js";
import { loadMainPage } from "../utils/helpers.js";

const router = express.Router();

/**
 * @swagger
 * /auth/register:
 *   get:
 *     summary: Affiche la page d'inscription
 *     description: Rendu de la page d'inscription pour les nouveaux utilisateurs
 *     tags: [Authentification]
 *     parameters:
 *       - in: query
 *         name: error
 *         schema:
 *           type: string
 *         description: Message d'erreur à afficher (optionnel)
 *     responses:
 *       200:
 *         description: Page d'inscription rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
router.get("/register", (req, res) => {
  res.render("002-register", {
    title: "Inscription",
    userType: null,
    error: req.query.error,
  });
});

/**
 * @swagger
 * /auth/login:
 *   get:
 *     summary: Affiche la page de connexion
 *     description: Rendu de la page de connexion pour les utilisateurs existants
 *     tags: [Authentification]
 *     parameters:
 *       - in: query
 *         name: error
 *         schema:
 *           type: string
 *         description: Message d'erreur à afficher (optionnel)
 *       - in: query
 *         name: success
 *         schema:
 *           type: string
 *         description: Message de succès à afficher (optionnel)
 *     responses:
 *       200:
 *         description: Page de connexion rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
router.get("/login", (req, res) => {
  res.render("001-login", {
    title: "Connexion",
    userType: null,
    error: req.query.error,
    success: req.query.success,
  });
});

/**
 * @swagger
 * /auth:
 *   post:
 *     summary: Créer un nouvel utilisateur et l'authentifier automatiquement
 *     description: Inscription d'un nouvel utilisateur, envoi d'un email de confirmation, et connexion automatique
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UserRegistration'
 *         application/x-www-form-urlencoded:
 *           schema:
 *             $ref: '#/components/schemas/UserRegistration'
 *     responses:
 *       200:
 *         description: Utilisateur créé et connecté avec succès - Redirection vers la page principale
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *         headers:
 *           Set-Cookie:
 *             schema:
 *               type: string
 *               description: Cookie d'authentification JWT HttpOnly
 *       400:
 *         description: Champs requis manquants ou données invalides
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       409:
 *         description: Utilisateur déjà existant
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       500:
 *         description: Erreur lors de l'envoi de l'email ou de l'authentification
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
router.post("/", async (req, res) => {
  try {
    const newUser = await userService.createUser(req.body);

    await emailService.sendInscriptionMail({
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      email: newUser.email,
    });
    const authResult = await userService.authenticate(
      newUser.email,
      req.body.password,
    );
    if (authResult.success) {
      configureTokenCookie(res, authResult.token);
    }
    loadMainPage(res, authResult);
  } catch (error) {
    const status = error.message.includes("déjà existe") ? 409 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Authentifier un utilisateur existant
 *     description: Connecte un utilisateur avec ses identifiants et stocke un token JWT dans un cookie HttpOnly
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UserLogin'
 *         application/x-www-form-urlencoded:
 *           schema:
 *             $ref: '#/components/schemas/UserLogin'
 *     responses:
 *       200:
 *         description: Authentification réussie - Redirection vers la page principale
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *         headers:
 *           Set-Cookie:
 *             schema:
 *               type: string
 *               description: Cookie d'authentification JWT HttpOnly
 *               example: "accessToken=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...; HttpOnly; Secure; SameSite=Strict"
 *       401:
 *         description: Échec de l'authentification - Page de connexion rendue avec message d'erreur
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       500:
 *         description: Erreur serveur - Page de connexion rendue avec message d'erreur
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await userService.authenticate(email, password);

    if (!result.success) {
      return res.render("001-login", {
        title: "Connexion",
        userType: "unregistered",
        error: result.message,
        success: false,
      });
    }

    configureTokenCookie(res, result.token);
    loadMainPage(res, result);
  } catch (error) {
    return res.status(500).render("001-login", {
      title: "Connexion",
      userType: "unregistered",
      error: error.message,
      success: null,
    });
  }
});

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Déconnecte l'utilisateur
 *     description: Supprime le cookie d'authentification et redirige vers la page de connexion
 *     tags: [Authentification]
 *     responses:
 *       200:
 *         description: Déconnexion réussie - Page de connexion rendue avec message de succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *         headers:
 *           Set-Cookie:
 *             schema:
 *               type: string
 *               description: Cookie d'authentification supprimé
 *               example: "accessToken=; HttpOnly; Secure; SameSite=Strict; Expires=Thu, 01 Jan 1970 00:00:00 GMT"
 */
router.post("/logout", (req, res) => {
  deleteTokenCookie(res);
  return res.status(200).render("001-login", {
    title: "Connexion",
    userType: "unregistered",
    error: null,
    success: "Déconnexion réussie",
  });
});

export { router as authController };
