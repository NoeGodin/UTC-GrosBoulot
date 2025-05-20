import express from 'express';
import {userService} from "../services/user.service.js";
import {configureTokenCookie} from "../utils/auth.js";
import {emailService} from "../services/mail.service.js";

const router = express.Router();

router.get('/register', (req, res) => {
  res.render('002-register', {
    title: 'Inscription',
    userType: null,
    error: req.query.error
  });
});

router.get('/login', (req, res) => {
  res.render('001-login', {
    title: 'Connexion',
    userType: null,
    error: req.query.error,
    success: req.query.success
  });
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
    loadMainPage(res, authResult);
  } catch (error) {
    const status = error.message.includes("déjà existe") ? 409 : 400;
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

    if (!result.success) {
      return res.render('001-login', {
        title: 'Connexion',
        userType: null,
        error: result.message,
        success: false
      });
    }
    
    configureTokenCookie(res, result.token);
    loadMainPage(res, result);
    return res
      .status(401)
      .json({ message: result.message || "Identifiants invalides" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Erreur serveur" });
  }
});

const loadMainPage = (res, user) => {
  const {isAdmin, recruiterOrganisationSiren} = user;
    if (isAdmin) {
        //res.redirect(301, "/user");
    } else if (recruiterOrganisationSiren) {
        //res.redirect(301, "/offer");
    } else {
        res.redirect(301, "/offer");
    }
}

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

export { router as authController };