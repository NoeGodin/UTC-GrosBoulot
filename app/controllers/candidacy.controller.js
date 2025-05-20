"use strict";

import { Router } from "express";
import { candidacyService } from "../services/candidacy.service.js";
import { offerService } from "../services/offer.service.js";
import {
  authMiddleware,
  adminAuthMiddleware,
} from "../middlewares/auth.middleware.js";
import {
  checkOfferAccess,
  checkCandidacyAccess,
  checkUserCandidaciesAccess,
} from "../middlewares/granular/candidacy.middleware.js";

const router = Router();

// Gérer les erreurs de manière cohérente
const handleErrors = (res, error) => {
  const status = error.message.includes("not found") ? 404 : 400;
  return res.status(status).json({ message: error.message });
};

/**
 * @swagger
 * /candidacy:
 *   get:
 *     summary: Récupère toutes les candidatures (admin seulement)
 *     tags: [Candidatures]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des candidatures
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Droits d'administrateur requis
 */
router.get("/", adminAuthMiddleware, async (req, res) => {
  try {

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const search = req.query.search || "";

    const result = await candidacyService.getCandidaciesByUserPaginated(
      req.user.email,
      page,
      limit,
      search
    );

    res.render("009-NORMAL-mes_candidatures",
      {
        candidacies: result.candidacies,
        currentPage: result.currentPage,
        totalPages: result.totalPages,
        search: result.search,
      });
  } catch (error) {
    res.status(500).render("error", { message: "Database error occurred" });
  }
});

/**
 * @swagger
 * /candidacy/user/{email}:
 *   get:
 *     summary: Récupère toutes les candidatures d'un utilisateur (utilisateur spécifique ou admin seulement)
 *     tags: [Candidatures]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *         description: Email de l'utilisateur
 *     responses:
 *       200:
 *         description: Liste des candidatures de l'utilisateur
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Accès refusé
 *       404:
 *         description: Utilisateur non trouvé
 */
router.get(
  "/user/:email",
  authMiddleware,
  checkUserCandidaciesAccess,
  async (req, res) => {
    try {
      const requestedEmail = req.params.email;
      const candidacies =
        await candidacyService.getCandidaciesByUser(requestedEmail);
      res.json(candidacies);
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

/**
 * @swagger
 * /candidacy/offer/{offerId}:
 *   get:
 *     summary: Récupère toutes les candidatures pour une offre (recruteurs de l'organisation ou admin seulement)
 *     tags: [Candidatures]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'offre
 *     responses:
 *       200:
 *         description: Liste des candidatures pour l'offre
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Accès refusé
 *       404:
 *         description: Offre non trouvée
 */
router.get(
  "/offer/:offerId",
  authMiddleware,
  checkOfferAccess,
  async (req, res) => {
    try {
      const offerId = Number(req.params.offerId);
      const candidacies = await candidacyService.getCandidaciesByOffer(offerId);
      res.json(candidacies);
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

/**
 * @swagger
 * /candidacy/{email}/{offerId}:
 *   get:
 *     summary: Récupère une candidature spécifique avec ses pièces jointes associées (utilisateur concerné, recruteurs de l'organisation ou admin seulement)
 *     tags: [Candidatures]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *         description: Email de l'utilisateur
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'offre
 *     responses:
 *       200:
 *         description: Détails de la candidature incluant les pièces jointes, les détails de l'offre et de l'utilisateur
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Accès refusé
 *       404:
 *         description: Candidature non trouvée
 */
router.get(
  "/:email/:offerId",
  authMiddleware,
  checkCandidacyAccess,
  async (req, res) => {
    try {
      const candidateEmail = req.params.email;
      const offerId = Number(req.params.offerId);
      const candidacy = await candidacyService.getCandidacy(
        candidateEmail,
        offerId,
      );
      res.json(candidacy);
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

router.get("/form", authMiddleware, async (req, res) => {
  try {
    const email = req.user.email;
    const id = Number(req.query.offerId);
    const offer = await offerService.getOfferById(id);
    const candidacy = await candidacyService.getCandidacy(email, id);
    res.render("008-NORMAL-candidacy", 
      {
        offer : offer,
        is_draft : !candidacy || candidacy.status === "brouillon",
        errorMessage: null
      }
    );
  } catch (error) {
    res.render("008-NORMAL-candidacy", {offer : offer, errorMessage: error.message})
  }
});

/**
 * @swagger
 * /candidacy:
 *   post:
 *     summary: Crée une nouvelle candidature (authentification requise)
 *     tags: [Candidatures]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [offerId]
 *             properties:
 *               offerId:
 *                 type: integer
 *               status:
 *                 type: string
 *                 enum: ["en attente", "refusé", "accepté"]
 *                 description: Statut de la candidature (par défaut "en attente")
 *     responses:
 *       201:
 *         description: Candidature créée avec succès
 *       400:
 *         description: Champs requis manquants, données invalides ou candidature déjà existante
 *       401:
 *         description: Non authentifié
 *       404:
 *         description: Utilisateur ou offre non trouvé
 */
router.post("/", authMiddleware, async (req, res) => {
  try {
    const userEmail = req.user.email;
    const candidacyData = {
      ...req.body,
      email: userEmail,
      status: req.body.status || "en attente",
    };

    const newCandidacy = await candidacyService.createCandidacy(candidacyData);
    res.status(201).json(newCandidacy);
  } catch (error) {
    res.render("008-NORMAL-candidacy", {offer : offer, errorMessage: error.message})
  }
});

/**
 * @swagger
 * /candidacy/{email}/{offerId}:
 *   put:
 *     summary: Met à jour le statut d'une candidature (recruteurs de l'organisation ou admin seulement)
 *     tags: [Candidatures]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *         description: Email de l'utilisateur
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'offre
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: ["en attente", "refusé", "accepté"]
 *                 description: Nouveau statut de la candidature
 *     responses:
 *       200:
 *         description: Candidature mise à jour avec succès
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Accès refusé
 *       404:
 *         description: Candidature non trouvée
 */
router.put(
  "/:email/:offerId",
  authMiddleware,
  checkOfferAccess,
  async (req, res) => {
    try {
      const candidateEmail = req.params.email;
      const offerId = Number(req.params.offerId);
      const updatedCandidacy = await candidacyService.updateCandidacyStatus(
        candidateEmail,
        offerId,
        req.body.status,
      );
      res.json(updatedCandidacy);
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

/**
 * @swagger
 * /candidacy/{email}/{offerId}:
 *   delete:
 *     summary: Supprime une candidature (utilisateur concerné, recruteurs de l'organisation ou admin seulement)
 *     tags: [Candidatures]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *         description: Email de l'utilisateur
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'offre
 *     responses:
 *       200:
 *         description: Candidature supprimée avec succès
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Accès refusé
 *       404:
 *         description: Candidature non trouvée
 */
router.delete(
  "/:email/:offerId",
  authMiddleware,
  checkCandidacyAccess,
  async (req, res) => {
    try {
      const candidateEmail = req.params.email;
      const offerId = Number(req.params.offerId);
      await candidacyService.deleteCandidacy(candidateEmail, offerId);
      res.json({ message: "Candidature deleted successfully" });
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

export { router as candidacyController };
