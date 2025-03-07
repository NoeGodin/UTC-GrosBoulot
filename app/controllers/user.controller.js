'use strict';

import { Router } from 'express';
import {generateToken} from "../utils/auth.js";

const router = Router();

// Mock database
// TODO : delete
const fakeUser = {
    id: 1,
    email: 'John@mail.com',
    password: 'password123',
};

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
router.post('/login', (req, res) => {
    const { email, password } = req.body;

    // TODO : replace with a database check
    if (email === fakeUser.email && password === fakeUser.password) {
        const token = generateToken(fakeUser);
        return res.json({ token });
    }

    return res.status(401).json({ message: 'Invalid credentials' });
});

export { router as userController };
