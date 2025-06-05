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
 *     summary: Récupère toutes les demandes de recruteur (Page d'administration)
 *     description: Affiche la page de gestion des demandes de recruteur avec pagination et recherche
 *     tags: [Demandes de recruteur]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Numéro de page pour la pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 5
 *           minimum: 1
 *           maximum: 100
 *         description: Nombre de demandes par page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Terme de recherche pour filtrer les demandes (email, prénom, nom, nom d'organisation, siren)
 *     responses:
 *       200:
 *         description: Page d'administration des demandes de recruteur rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Droits administrateur requis
 *       500:
 *         description: Erreur de base de données
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 error:
 *                   type: string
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

/**
 * @swagger
 * /request-recruiter/form:
 *   get:
 *     summary: Affiche le formulaire de demande de recruteur
 *     description: Affiche la page permettant à un utilisateur non-recruteur de faire une demande pour devenir recruteur
 *     tags: [Demandes de recruteur]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Page du formulaire de demande rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Utilisateur déjà recruteur ou ne peut pas faire de demande
 *       500:
 *         description: Erreur lors du chargement des organisations
 */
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
 *     summary: Crée une nouvelle demande de recruteur
 *     description: Permet à un utilisateur non-recruteur de faire une demande pour devenir recruteur d'une organisation
 *     tags: [Demandes de recruteur]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RequestRecruiterCreate'
 *         application/x-www-form-urlencoded:
 *           schema:
 *             $ref: '#/components/schemas/RequestRecruiterCreate'
 *     responses:
 *       201:
 *         description: Demande de recruteur créée avec succès - Page rendue avec message de confirmation
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       400:
 *         description: Données invalides - Page rendue avec message d'erreur
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Utilisateur déjà recruteur ou ne peut pas faire de demande
 *       404:
 *         description: Organisation non trouvée - Page rendue avec message d'erreur
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       409:
 *         description: Une demande pour cet utilisateur et cette organisation existe déjà - Page rendue avec message d'erreur
 *         content:
 *           text/html:
 *             schema:
 *               type: string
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
 * /request-recruiter/status/{email}/{organisationSiren}:
 *   post:
 *     summary: Met à jour le statut d'une demande de recruteur (Administration)
 *     description: Permet aux administrateurs de valider, refuser ou mettre en attente une demande de recruteur
 *     tags: [Demandes de recruteur]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Email de l'utilisateur ayant fait la demande
 *         example: "john.doe@example.com"
 *       - in: path
 *         name: organisationSiren
 *         required: true
 *         schema:
 *           type: integer
 *         description: Numéro SIREN de l'organisation concernée
 *         example: 123456789
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RequestRecruiterStatusUpdate'
 *         application/x-www-form-urlencoded:
 *           schema:
 *             $ref: '#/components/schemas/RequestRecruiterStatusUpdate'
 *     responses:
 *       302:
 *         description: Statut mis à jour avec succès - Redirection vers la liste des demandes
 *         headers:
 *           Location:
 *             schema:
 *               type: string
 *               example: "/request-recruiter"
 *       400:
 *         description: Statut invalide ou données manquantes
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Droits administrateur requis
 *       404:
 *         description: Demande de recruteur non trouvée
 *       500:
 *         description: Erreur interne du serveur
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
