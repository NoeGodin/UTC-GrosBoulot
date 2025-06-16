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
import { sirenValidator, standardHandleErrors } from "../utils/helpers.js";

const router = Router();

/**
 * @swagger
 * /request-organisation:
 *   get:
 *     summary: Récupère toutes les demandes d'organisation (Page d'administration)
 *     description: Affiche la page de gestion des demandes d'organisation avec pagination et recherche
 *     tags: [Demandes d'organisation]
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
 *         description: Page d'administration des demandes d'organisation rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Droits administrateur requis
 *       500:
 *         description: Erreur interne du serveur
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
 *     description: Retourne si l'utilisateur authentifié est éligible pour créer une demande d'organisation
 *     tags: [Demandes d'organisation]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Résultat de la vérification d'éligibilité
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 canRequest:
 *                   type: boolean
 *                   description: Indique si l'utilisateur peut faire une demande d'organisation
 *                   example: true
 *       401:
 *         description: Non autorisé - Authentification requise
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Utilisateur non trouvé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       500:
 *         description: Erreur interne du serveur
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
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
 * /request-organisation/form:
 *   get:
 *     summary: Affiche le formulaire de demande d'organisation
 *     description: Affiche la page permettant à un utilisateur non-recruteur de créer une demande d'organisation
 *     tags: [Demandes d'organisation]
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
 *         description: Erreur lors du chargement de la page
 */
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
  }
);

/**
 * @swagger
 * /request-organisation:
 *   post:
 *     summary: Crée une nouvelle demande d'organisation
 *     description: Permet à un utilisateur non-recruteur de faire une demande pour créer une nouvelle organisation
 *     tags: [Demandes d'organisation]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - siren
 *               - name
 *               - type
 *               - headOffice
 *             properties:
 *               siren:
 *                 type: integer
 *                 description: Numéro SIREN unique de l'organisation
 *                 example: 123456789
 *                 minimum: 100000000
 *                 maximum: 999999999
 *               name:
 *                 type: string
 *                 description: Nom officiel de l'organisation
 *                 example: "ACME Corporation"
 *                 minLength: 1
 *                 maxLength: 255
 *               type:
 *                 type: string
 *                 enum: ['association', 'Eurl', 'Sarl', 'SASU']
 *                 description: Forme juridique de l'organisation
 *                 example: "SASU"
 *               headOffice:
 *                 type: string
 *                 description: Adresse complète du siège social
 *                 example: "123 Rue de la Paix, 75001 Paris, France"
 *                 minLength: 1
 *                 maxLength: 500
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             required:
 *               - siren
 *               - name
 *               - type
 *               - headOffice
 *             properties:
 *               siren:
 *                 type: integer
 *                 description: Numéro SIREN unique de l'organisation
 *                 example: 123456789
 *                 minimum: 100000000
 *                 maximum: 999999999
 *               name:
 *                 type: string
 *                 description: Nom officiel de l'organisation
 *                 example: "ACME Corporation"
 *                 minLength: 1
 *                 maxLength: 255
 *               type:
 *                 type: string
 *                 enum: ['association', 'Eurl', 'Sarl', 'SASU']
 *                 description: Forme juridique de l'organisation
 *                 example: "SASU"
 *               headOffice:
 *                 type: string
 *                 description: Adresse complète du siège social
 *                 example: "123 Rue de la Paix, 75001 Paris, France"
 *                 minLength: 1
 *                 maxLength: 500
 *     responses:
 *       302:
 *         description: Demande d'organisation créée avec succès - Redirection vers la page d'accueil
 *         headers:
 *           Location:
 *             schema:
 *               type: string
 *               example: "/"
 *       400:
 *         description: Données invalides ou champs requis manquants
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Utilisateur déjà recruteur ou ne peut pas faire de demande
 *       409:
 *         description: Organisation avec ce SIREN ou demande déjà existante
 *       500:
 *         description: Erreur interne du serveur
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
  }
);

/**
 * @swagger
 * /request-organisation/{siren}/status:
 *   post:
 *     summary: Met à jour le statut d'une demande d'organisation (Administration)
 *     description: Permet aux administrateurs de valider, refuser ou mettre en attente une demande d'organisation
 *     tags: [Demandes d'organisation]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: siren
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 100000000
 *           maximum: 999999999
 *         description: Numéro SIREN de l'organisation concernée
 *         example: 123456789
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: ['en attente', 'refusé', 'accepté']
 *                 description: Nouveau statut de la demande d'organisation
 *                 example: "accepté"
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: ['en attente', 'refusé', 'accepté']
 *                 description: Nouveau statut de la demande d'organisation
 *                 example: "accepté"
 *     responses:
 *       302:
 *         description: Statut mis à jour avec succès - Redirection vers la liste des demandes
 *         headers:
 *           Location:
 *             schema:
 *               type: string
 *               example: "/request-organisation"
 *       400:
 *         description: Statut manquant ou invalide
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Droits administrateur requis
 *       404:
 *         description: Demande d'organisation non trouvée
 *       500:
 *         description: Erreur interne du serveur
 */
router.post(
  "/:organisationSiren/status",
  adminAuthMiddleware,
  sirenValidator,
  async (req, res) => {
    try {
      const siren = Number(req.params.organisationSiren);
      const { status } = req.body;

      if (!status) {
        standardHandleErrors(res, { message: "Status is required." });
        return;
      }

      await requestOrganisationService.updateRequestOrganisationStatus(
        siren,
        status
      );
      res.redirect("/request-organisation");
    } catch (error) {
      standardHandleErrors(res, error);
    }
  }
);

export { router as requestOrganisationController };
