"use strict";

import { Router } from "express";
import { requestRecruiterService } from "../services/request_recruiter.service.js";
import {
  authMiddleware,
  adminAuthMiddleware,
} from "../middlewares/auth.middleware.js";
import {
  checkNotRecruiter,
  checkCanRequestRecruiter,
} from "../middlewares/granular/request_recruiter.middleware.js";
import { organisationService } from "../services/organisation.service.js";

const router = Router();

/**
 * @swagger
 * /request-recruiter:
 *   get:
 *     summary: Récupère les demandes de recruteur avec pagination et recherche (admin seulement)
 *     tags: [Demandes de recruteur]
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
 *         description: Liste paginée des demandes de recruteur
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

    const result = await requestRecruiterService.getAllRequestRecruiters({
      page,
      limit,
      search,
    });

    res.json(result);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Database error occurred", error: error.message });
  }
});

/**
 * @swagger
 * /request-recruiter/can-request:
 *   get:
 *     summary: Vérifie si l'utilisateur connecté peut faire une demande de recruteur
 *     tags: [Demandes de recruteur]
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
router.get("/can-request", authMiddleware, async (req, res) => {
  try {
    const userEmail = req.user.email;
    const canRequest =
      await requestRecruiterService.canUserRequestToBeRecruiter(userEmail);
    res.json({ canRequest });
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 500;
    return res.status(status).json({ message: error.message });
  }
});

router.get(
  "/form",
  authMiddleware,
  checkNotRecruiter,
  checkCanRequestRecruiter,
  async (req, res) => {
    const organisations = await organisationService.getAllOrganisations();
    res.render("004-NORMAL-devenir_recruteur", {
      errorMessage: null,
      organisations: organisations,
    });
  },
);

/**
 * @swagger
 * /request-recruiter:
 *   post:
 *     summary: Crée une nouvelle demande de recruteur (utilisateurs non recruteurs seulement)
 *     tags: [Demandes de recruteur]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [organisationSiren]
 *             properties:
 *               organisationSiren:
 *                 type: integer
 *                 description: SIREN de l'organisation
 *     responses:
 *       201:
 *         description: Demande de recruteur créée avec succès
 *       400:
 *         description: Champs requis manquants, données invalides ou utilisateur déjà recruteur
 *       401:
 *         description: Non authentifié
 *       404:
 *         description: Organisation non trouvée
 *       409:
 *         description: Une demande pour cet utilisateur et cette organisation existe déjà
 */
router.post(
  "/",
  authMiddleware,
  checkNotRecruiter,
  checkCanRequestRecruiter,
  async (req, res) => {
    try {
      const userEmail = req.user.email;

      const requestData = {
        ...req.body,
        email: userEmail,
      };

      const newRequest =
        await requestRecruiterService.createRequestRecruiter(requestData);
      res.status(201).json(newRequest);
    } catch (error) {
      let status = 400;
      if (error.message.includes("already exists")) {
        status = 409;
      } else if (error.message.includes("not found")) {
        status = 404;
      }
      res.status(status).render("004-NORMAL-devenir_recruteur", {
        errorMessage: error.message,
      });
    }
  },
);

/**
 * @swagger
 * /request-recruiter/{email}/{organisationSiren}/status:
 *   put:
 *     summary: Met à jour le statut d'une demande de recruteur (admin seulement)
 *     tags: [Demandes de recruteur]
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
 *         name: organisationSiren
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
 *         description: Demande de recruteur non trouvée
 */
router.put(
  "/:email/:organisationSiren/status",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const email = req.params.email;
      const organisationSiren = Number(req.params.organisationSiren);
      const { status } = req.body;

      if (!status) {
        return res.status(400).json({ message: "Status is required" });
      }

      const updatedRequest =
        await requestRecruiterService.updateRequestRecruiterStatus(
          email,
          organisationSiren,
          status,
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
  },
);

export { router as requestRecruiterController };
