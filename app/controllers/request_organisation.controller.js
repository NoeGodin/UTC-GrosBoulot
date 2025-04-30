"use strict";

import { Router } from "express";
import { requestOrganisationService } from "../services/request_organisation.service.js";
import {
  authMiddleware,
  adminAuthMiddleware,
} from "../middlewares/auth.middleware.js";

const router = Router();

/**
 * @swagger
 * /request-organisation:
 *   get:
 *     summary: Récupère les demandes d'organisation avec pagination et recherche (admin seulement)
 *     tags: [Demandes d'organisation]
 *     security:
 *       - BearerAuth: []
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
 *           default: 5
 *         description: Nombre d'éléments par page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Terme de recherche (email, prénom, nom, nom d'organisation, siren)
 *     responses:
 *       200:
 *         description: Liste paginée des demandes d'organisation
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

    const result = await requestOrganisationService.getAllRequestOrganisations(
      {
        page,
        limit,
        search,
      },
      req.pool,
    );

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Database error occurred" });
  }
});

/**
 * @swagger
 * /request-organisation/can-request:
 *   get:
 *     summary: Vérifie si l'utilisateur connecté peut faire une demande d'organisation
 *     tags: [Demandes d'organisation]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Résultat de la vérification
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 canRequest:
 *                   type: boolean
 *                   description: Indique si l'utilisateur peut faire une demande
 *       401:
 *         description: Non authentifié
 */
router.get("/can-request/check", authMiddleware, async (req, res) => {
  try {
    const userEmail = req.user.email;
    const canRequest =
      await requestOrganisationService.canUserRequestOrganisation(
        userEmail,
        req.pool,
      );
    res.json({ canRequest });
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 500;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /request-organisation:
 *   post:
 *     summary: Crée une nouvelle demande d'organisation (utilisateurs non recruteurs seulement)
 *     tags: [Demandes d'organisation]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [siren, name, type, headOffice]
 *             properties:
 *               siren:
 *                 type: integer
 *                 description: SIREN de l'organisation
 *               name:
 *                 type: string
 *                 description: Nom de l'organisation
 *               type:
 *                 type: string
 *                 enum: [association, Eurl, Sarl, SASU]
 *                 description: Type d'organisation
 *               headOffice:
 *                 type: string
 *                 description: Siège social de l'organisation
 *     responses:
 *       201:
 *         description: Demande d'organisation créée avec succès
 *       400:
 *         description: Champs requis manquants, données invalides ou utilisateur déjà recruteur
 *       401:
 *         description: Non authentifié
 *       409:
 *         description: Organisation ou demande déjà existante
 */
router.post("/", authMiddleware, async (req, res) => {
  try {
    const userEmail = req.user.email;
    const recruiterOrganisationSiren = req.user.recruiterOrganisationSiren;

    // Vérifier que l'utilisateur n'est pas déjà recruteur
    if (recruiterOrganisationSiren) {
      return res
        .status(400)
        .json({ message: "You are already a recruiter for an organization" });
    }

    // Vérifier si l'utilisateur peut faire une demande
    const canRequest =
      await requestOrganisationService.canUserRequestOrganisation(
        userEmail,
        req.pool,
      );
    if (!canRequest) {
      return res
        .status(400)
        .json({ message: "You already have a pending organization request" });
    }

    // Ajouter l'email de l'utilisateur aux données de la demande
    const requestData = {
      ...req.body,
      requester: userEmail,
    };

    const newRequest =
      await requestOrganisationService.createRequestOrganisation(
        requestData,
        req.pool,
      );
    res.status(201).json(newRequest);
  } catch (error) {
    let status = 400;
    if (error.message.includes("already exists")) {
      status = 409;
    } else if (error.message.includes("not found")) {
      status = 404;
    }
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /request-organisation/{siren}/status:
 *   put:
 *     summary: Met à jour le statut d'une demande d'organisation (admin seulement)
 *     tags: [Demandes d'organisation]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: siren
 *         required: true
 *         schema:
 *           type: integer
 *         description: SIREN de l'organisation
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
 *                 enum: [en attente, refusé, accepté]
 *                 description: Nouveau statut de la demande
 *     responses:
 *       200:
 *         description: Statut de la demande mis à jour avec succès
 *       400:
 *         description: Statut invalide
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Droits d'administrateur requis
 *       404:
 *         description: Demande d'organisation non trouvée
 */
router.put("/:siren/status", adminAuthMiddleware, async (req, res) => {
  try {
    const siren = Number(req.params.siren);
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ message: "Status is required" });
    }

    const updatedRequest =
      await requestOrganisationService.updateRequestOrganisationStatus(
        siren,
        status,
        req.pool,
      );
    res.json(updatedRequest);
  } catch (error) {
    let status = 400;
    if (error.message.includes("not found")) {
      status = 404;
    } else if (error.message.includes("Invalid status")) {
      status = 400;
    }
    return res.status(status).json({ message: error.message });
  }
});

export { router as requestOrganisationController };
