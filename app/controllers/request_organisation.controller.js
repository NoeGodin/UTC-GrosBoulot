"use strict";

import { Router } from "express";
import { requestOrganisationService } from "../services/request_organisation.service.js";
import {
  adminAuthMiddleware,
  authMiddleware,
} from "../middlewares/auth.middleware.js";
import {
  checkCanRequest,
  checkNotRecruiter,
} from "../middlewares/granular/request_organisation.middleware.js";
import { standardHandleErrors } from "../utils/helpers.js";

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

    const result = await requestOrganisationService.getAllRequestOrganisations({
      page,
      limit,
      search,
    });

    console.log(result.requests[0])

    res.render("020-BACKOFFICE-organisations", {
      requests: result.requests || [],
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
router.get("/can-request", authMiddleware, async (req, res) => {
  try {
    const userEmail = req.user.email;
    const canRequest =
      await requestOrganisationService.canUserRequestOrganisation(userEmail);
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
router.post(
  "/",
  authMiddleware,
  checkNotRecruiter,
  checkCanRequest,
  async (req, res) => {
    try {
      const userEmail = req.user.email;

      const requestData = {
        ...req.body,
        requester: userEmail,
      };

      const newRequest =
        await requestOrganisationService.createRequestOrganisation(requestData);
      res.redirect("/");
    } catch (error) {
      standardHandleErrors(res, error);
    }
  },
);

router.get(
  "/form",
  authMiddleware,
  checkNotRecruiter,
  checkCanRequest,
  async (req, res) => {
    try {
      res.render("003-NORMAL-ajouter_organisation", { errorMessage: null });
    } catch (error) {
      res.render("003-NORMAL-ajouter_organisation", {
        errorMessage: error.message,
      });
    }
  },
);

/**
 * @swagger
 * /request-organisation/{siren}/status:
 *   post:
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
router.post("/:siren/status", adminAuthMiddleware, async (req, res) => {
  try {
    const siren = Number(req.params.siren);
    const { status } = req.body;

    if (!status) {
      standardHandleErrors(res, {message: "Status is required."});
      return;
    }

    const updatedRequest =
      await requestOrganisationService.updateRequestOrganisationStatus(
        siren,
        status,
      );

    // TODO create the organisation once the request is accepted.

    //res.json(updatedRequest);
    res.redirect("/request-organisation");
  } catch (error) {
    standardHandleErrors(res, error);
  }
});

export { router as requestOrganisationController };
