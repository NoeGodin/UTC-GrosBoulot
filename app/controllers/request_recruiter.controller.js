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
import { standardHandleErrors } from "../utils/helpers.js";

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

    console.log(result.requests[0])

    res.render("021-BACKOFFICE-recruiters", {
      requests: result.requests || [],
      currentPage: result.currentPage,
      totalPages: result.totalPages,
      search: result.search,
      limit: limit,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Database error occurred", error: error.message });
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
      success: null,
      error: null,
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
      res.status().json(newRequest);
      res.status(201).render("004-NORMAL-devenir_recruteur", {
        success: `Vous avez demandé à devenir recruteur pour ${newRequest.organisationName}.`,
        error: null,
      });
    } catch (error) {
      let status = 400;
      if (error.message.includes("already exists")) {
        status = 409;
      } else if (error.message.includes("not found")) {
        status = 404;
      }
      res.status(status).render("004-NORMAL-devenir_recruteur", {
        error: error.message,
      });
    }
  },
);

/**
 * @swagger
 * /request-recruiter/status/{email}/{organisationSiren}/:
 *   post:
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
router.post(
  "/status/:email/:organisationSiren",
  adminAuthMiddleware,
  async (req, res) => {
    try {
      const email = req.params.email;
      const organisationSiren = Number(req.params.organisationSiren);
      const { status } = req.body;

      const updatedRequest =
        await requestRecruiterService.updateRequestRecruiterStatus(
          email,
          organisationSiren,
          status,
        );

      //res.json(updatedRequest);
      res.redirect("/request-recruiter");
    } catch (error) {
      standardHandleErrors(res, error);
    }
  },
);

export { router as requestRecruiterController };
