'use strict';

import { Router } from 'express';
import { userService } from '../services/user.service.js';

const router = Router();

/**
 * @swagger
 * user/login:
 *   post:
 *     summary: Authentifier un utilisateur
 *     description: Authentifie un utilisateur avec ses identifiants (email et mot de passe), retourne un jeton JWT en cas de succès.
 *     tags:
 *       - Authentification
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
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 *                   description: Jeton JWT pour accéder aux routes protégées
 *                   example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *       401:
 *         description: Échec de l'authentification
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Identifiants invalides
 *       500:
 *         description: Erreur serveur
 */
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const result = await userService.authenticate(email, password);

        if (result.success) {
            return res.json({ token: result.token });
        }

        return res.status(401).json({ message: 'Invalid credentials' });
    } catch (error) {
        return res.status(500).json({ message: 'Server error' });
    }
});

export { router as userController };