"use strict";

import { Router } from "express";
import { candidacyService } from "../services/candidacy.service.js";
import {
  authMiddleware,
  adminAuthMiddleware,
} from "../middlewares/auth.middleware.js";

const router = Router();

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
    const candidacies = await candidacyService.getAllCandidacies(req.pool);
    res.json(candidacies);
  } catch (error) {
    res.status(500).json({ message: "Database error occurred" });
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
router.get("/user/:email", authMiddleware, async (req, res) => {
  try {
    const requestedEmail = req.params.email;
    const userEmail = req.user.email;
    const isAdmin = req.user.isAdmin;

    // seul utilisateur propriétaire ou admin
    if (userEmail !== requestedEmail && !isAdmin) {
      return res.status(403).json({
        message: "Access denied. You can only access your own candidacies.",
      });
    }

    const candidacies = await candidacyService.getCandidaciesByUser(
      requestedEmail,
      req.pool,
    );
    res.json(candidacies);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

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
router.get("/offer/:offerId", authMiddleware, async (req, res) => {
  try {
    const offerId = Number(req.params.offerId);
    const isAdmin = req.user.isAdmin;
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    // recruteur fait partie de l'organisation qui a posté l'offre
    if (!isAdmin) {
      const isAuthorizedRecruiter =
        await candidacyService.isOfferFromOrganisation(
          offerId,
          recruiterOrganisationSiren,
          req.pool,
        );

      if (!isAuthorizedRecruiter) {
        return res.status(403).json({
          message:
            "Access denied. You must be a recruiter of the organization that posted this offer.",
        });
      }
    }

    const candidacies = await candidacyService.getCandidaciesByOffer(
      offerId,
      req.pool,
    );
    res.json(candidacies);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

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
router.get("/:email/:offerId", authMiddleware, async (req, res) => {
  try {
    const candidateEmail = req.params.email;
    const offerId = Number(req.params.offerId);
    const userEmail = req.user.email;
    const isAdmin = req.user.isAdmin;
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    const isOwnCandidacy = userEmail === candidateEmail;

    // Pour les non-admin et non-propriétaires, vérifier que c'est un recruteur de l'organisation
    if (!isAdmin && !isOwnCandidacy) {
      const isAuthorizedRecruiter =
        await candidacyService.isOfferFromOrganisation(
          offerId,
          recruiterOrganisationSiren,
          req.pool,
        );

      if (!isAuthorizedRecruiter) {
        return res.status(403).json({
          message:
            "Access denied. You must be the candidate, a recruiter of the organization, or an admin.",
        });
      }
    }

    const candidacy = await candidacyService.getCandidacy(
      candidateEmail,
      offerId,
      req.pool,
    );
    res.json(candidacy);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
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

    const newCandidacy = await candidacyService.createCandidacy(
      candidacyData,
      req.pool,
    );
    res.status(201).json(newCandidacy);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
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
router.put("/:email/:offerId", authMiddleware, async (req, res) => {
  try {
    const candidateEmail = req.params.email;
    const offerId = Number(req.params.offerId);
    const isAdmin = req.user.isAdmin;
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    // Pour les non-admin, vérifier que c'est un recruteur de l'organisation
    if (!isAdmin) {
      const isAuthorizedRecruiter =
        await candidacyService.isOfferFromOrganisation(
          offerId,
          recruiterOrganisationSiren,
          req.pool,
        );

      if (!isAuthorizedRecruiter) {
        return res.status(403).json({
          message:
            "Access denied. Only recruiters of the organization or admins can update candidacy status.",
        });
      }
    }

    const updatedCandidacy = await candidacyService.updateCandidacyStatus(
      candidateEmail,
      offerId,
      req.body.status,
      req.pool,
    );
    res.json(updatedCandidacy);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /candidacy/{email}/{offerId}:
 *   delete:
 *     summary: Supprime une candidature (recruteurs de l'organisation ou admin seulement)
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
router.delete("/:email/:offerId", authMiddleware, async (req, res) => {
  try {
    const candidateEmail = req.params.email;
    const offerId = Number(req.params.offerId);
    const isAdmin = req.user.isAdmin;
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    // Pour les non-admin, vérifier que c'est un recruteur de l'organisation
    if (!isAdmin) {
      const isAuthorizedRecruiter =
        await candidacyService.isOfferFromOrganisation(
          offerId,
          recruiterOrganisationSiren,
          req.pool,
        );

      if (!isAuthorizedRecruiter) {
        return res.status(403).json({
          message:
            "Access denied. Only recruiters of the organization or admins can delete candidacies.",
        });
      }
    }

    await candidacyService.deleteCandidacy(candidateEmail, offerId, req.pool);
    res.json({ message: "Candidature deleted successfully" });
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

export { router as candidacyController };
