"use strict";

import url from "url";
import { Router } from "express";
import { candidacyService } from "../services/candidacy.service.js";
import { offerService } from "../services/offer.service.js";
import { attachmentService } from "../services/attachments.service.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  checkOfferAccess,
  checkCandidacyAccess,
} from "../middlewares/granular/candidacy.middleware.js";
import { handleUploadError, upload } from "../utils/file.js";
import {
  emailValidator,
  offerIdValidator,
  standardHandleErrors,
} from "../utils/helpers.js";

const router = Router();

/**
 * @swagger
 * /candidacy/view/{email}/{offerId}:
 *   get:
 *     summary: Affiche les détails d'une candidature
 *     description: Affiche la page de détails d'une candidature avec les pièces jointes. Accessible au candidat, aux recruteurs de l'organisation et aux administrateurs.
 *     tags: [Candidatures]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Email du candidat
 *         example: "candidat@example.com"
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de l'offre concernée
 *         example: 123
 *     responses:
 *       200:
 *         description: Page de détails de la candidature rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Vous ne pouvez voir que vos propres candidatures ou celles de votre organisation
 *       404:
 *         description: Candidature non trouvée
 *       500:
 *         description: Erreur interne du serveur
 */
router.get(
  "/view/:email/:offerId",
  authMiddleware,
  emailValidator,
  offerIdValidator,
  checkCandidacyAccess,
  async (req, res) => {
    try {
      const email = req.params.email;
      const offerId = req.params.offerId;
      const [candidacy, offer] = await Promise.all([
        candidacyService.getCandidacy(email, offerId),
        offerService.getOfferById(offerId),
      ]);

      if (!candidacy) throw Error("Pas de candidature pour cette offre.");

      res.status(200).render("008-2-NORMAL-candidacy_view", {
        email: email,
        offerId: offerId,
        offer: offer,
        attachments: candidacy.attachments,
        errorMessage: null,
      });
    } catch (error) {
      standardHandleErrors(res, error);
    }
  }
);

/**
 * @swagger
 * /candidacy/form:
 *   get:
 *     summary: Affiche la liste des candidatures de l'utilisateur connecté
 *     description: Affiche la page de gestion des candidatures personnelles avec pagination et recherche
 *     tags: [Candidatures]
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
 *         description: Nombre de candidatures par page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Terme de recherche pour filtrer les candidatures
 *       - in: query
 *         name: success
 *         schema:
 *           type: string
 *         description: Message de succès à afficher (optionnel)
 *     responses:
 *       200:
 *         description: Page des candidatures personnelles rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       500:
 *         description: Erreur interne du serveur
 */
router.get("/form", authMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const search = req.query.search || "";
    const success = req.query.success || null;

    const result = await candidacyService.getCandidaciesByUserPaginated(
      req.user.email,
      page,
      limit,
      search
    );

    res.render("009-NORMAL-mes_candidatures", {
      email: req.user.email,
      candidacies: result.candidacies,
      currentPage: result.currentPage,
      totalPages: result.totalPages,
      search: result.search,
      success: success,
    });
  } catch (error) {
    standardHandleErrors(res, error);
  }
});

/**
 * @swagger
 * /candidacy/form/{offerId}:
 *   get:
 *     summary: Affiche le formulaire de candidature pour une offre
 *     description: Affiche la page de candidature pour une offre spécifique. Redirige vers la vue de candidature si l'utilisateur a déjà candidaté.
 *     tags: [Candidatures]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de l'offre pour laquelle candidater
 *         example: 123
 *     responses:
 *       200:
 *         description: Page du formulaire de candidature rendue avec succès
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       302:
 *         description: Redirection vers la vue de candidature existante
 *         headers:
 *           Location:
 *             schema:
 *               type: string
 *               example: "/candidacy/view/user@example.com/123"
 *       401:
 *         description: Non autorisé - Authentification requise
 *       404:
 *         description: Offre non trouvée
 *       500:
 *         description: Erreur lors du chargement du formulaire
 */
router.get(
  "/form/:offerId",
  authMiddleware,
  offerIdValidator,
  async (req, res) => {
    try {
      const email = req.user.email;
      const id = Number(req.params.offerId);
      const offer = await offerService.getOfferById(id);
      const candidacy = await candidacyService.getCandidacy(email, id);
      if (candidacy) res.redirect("/candidacy/view/" + email + "/" + id);

      res.render("008-1-NORMAL-candidacy_form", {
        offer: offer,
        errorMessage: null,
      });
    } catch (error) {
      res.render("008-1-NORMAL-candidacy_form", {
        offer: {},
        errorMessage: error.message,
      });
    }
  }
);

/**
 * @swagger
 * /candidacy/offer/{offerId}:
 *   get:
 *     summary: Récupère toutes les candidatures pour une offre (Recruteurs de l'organisation ou admin seulement)
 *     description: Retourne la liste des candidatures pour une offre spécifique. Accessible aux recruteurs de l'organisation et aux administrateurs.
 *     tags: [Candidatures]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de l'offre
 *         example: 123
 *     responses:
 *       200:
 *         description: Liste des candidatures pour l'offre récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   email:
 *                     type: string
 *                     format: email
 *                     description: Email du candidat
 *                     example: "candidat@example.com"
 *                   offerId:
 *                     type: integer
 *                     description: ID de l'offre
 *                     example: 123
 *                   status:
 *                     type: string
 *                     enum: ["en attente", "refusé", "accepté"]
 *                     description: Statut de la candidature
 *                     example: "en attente"
 *                   createdAt:
 *                     type: string
 *                     format: date-time
 *                     description: Date de soumission de la candidature
 *                   updatedAt:
 *                     type: string
 *                     format: date-time
 *                     description: Date de dernière mise à jour
 *                   attachments:
 *                     type: array
 *                     description: Liste des pièces jointes
 *                     items:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: integer
 *                         filename:
 *                           type: string
 *                         originalname:
 *                           type: string
 *                         mimetype:
 *                           type: string
 *                         size:
 *                           type: integer
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Vous devez être recruteur de l'organisation ou administrateur
 *       404:
 *         description: Offre non trouvée
 *       500:
 *         description: Erreur interne du serveur
 */
router.get(
  "/offer/:offerId",
  authMiddleware,
  offerIdValidator,
  checkOfferAccess,
  async (req, res) => {
    try {
      const offerId = Number(req.params.offerId);
      const candidacies = await candidacyService.getCandidaciesByOffer(offerId);
      res.json(candidacies);
    } catch (error) {
      standardHandleErrors(res, error);
    }
  }
);

/**
 * @swagger
 * /candidacy/delete/{email}/{offerId}:
 *   post:
 *     summary: Supprime une candidature
 *     description: Permet de supprimer une candidature. Accessible au candidat concerné, aux recruteurs de l'organisation et aux administrateurs.
 *     tags: [Candidatures]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Email du candidat
 *         example: "candidat@example.com"
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de l'offre
 *         example: 123
 *     responses:
 *       302:
 *         description: Candidature supprimée avec succès - Redirection vers la liste des candidatures
 *         headers:
 *           Location:
 *             schema:
 *               type: string
 *               example: "/candidacy/form?success=La candidature a bien été supprimé."
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Vous ne pouvez supprimer que vos propres candidatures
 *       404:
 *         description: Candidature non trouvée
 *       500:
 *         description: Erreur interne du serveur
 */
router.post(
  "/delete/:email/:offerId",
  authMiddleware,
  emailValidator,
  offerIdValidator,
  checkCandidacyAccess,
  async (req, res) => {
    try {
      const candidateEmail = req.params.email;
      const offerId = Number(req.params.offerId);
      await candidacyService.deleteCandidacy(candidateEmail, offerId);
      res.redirect(
        url.format({
          pathname: "/candidacy/form",
          query: {
            success: "La candidature a bien été supprimé.",
          },
        })
      );
    } catch (error) {
      standardHandleErrors(res, error);
    }
  }
);

/**
 * @swagger
 * /candidacy:
 *   post:
 *     summary: Crée une nouvelle candidature avec pièces jointes
 *     description: Permet à un utilisateur authentifié de soumettre une candidature pour une offre avec des fichiers joints
 *     tags: [Candidatures]
 *     security:
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - offerId
 *             properties:
 *               offerId:
 *                 type: integer
 *                 description: ID de l'offre pour laquelle candidater
 *                 example: 123
 *                 minimum: 1
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Fichiers à joindre à la candidature (CV, lettre de motivation, etc.)
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             required:
 *               - offerId
 *             properties:
 *               offerId:
 *                 type: integer
 *                 description: ID de l'offre pour laquelle candidater
 *                 example: 123
 *                 minimum: 1
 *     responses:
 *       200:
 *         description: Candidature créée avec succès - Page de confirmation rendue
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       400:
 *         description: Données invalides ou candidature déjà existante
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       401:
 *         description: Non autorisé - Authentification requise
 *       404:
 *         description: Offre non trouvée
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 *       500:
 *         description: Erreur lors de la création de la candidature
 *         content:
 *           text/html:
 *             schema:
 *               type: string
 */
router.post("/", authMiddleware, upload.any(), async (req, res) => {
  try {
    const userEmail = req.user.email;
    const offerId = Number(req.body.offerId);
    const files = req.files;

    const offer = await offerService.getOfferById(offerId);

    const newCandidacy = await candidacyService.createCandidacy({
      email: userEmail,
      offerId,
      status: "en attente",
    });

    const attachements = await Promise.all(
      files.map((f) =>
        attachmentService.createAttachment(userEmail, offerId, f)
      )
    );

    res.status(200).render("008-2-NORMAL-candidacy_view", {
      email: userEmail,
      offerId: offerId,
      offer: offer,
      attachments: attachements,
      errorMessage: null,
    });
  } catch (error) {
    return res.status(500).render("008-1-NORMAL-candidacy_form", {
      offer: offer,
      errorMessage: error.message,
    });
  }
});

/**
 * @swagger
 * /candidacy/{email}/{offerId}:
 *   put:
 *     summary: Met à jour le statut d'une candidature (Recruteurs de l'organisation ou admin seulement)
 *     description: Permet aux recruteurs de l'organisation de modifier le statut d'une candidature (accepter, refuser, remettre en attente)
 *     tags: [Candidatures]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Email du candidat
 *         example: "candidat@example.com"
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de l'offre
 *         example: 123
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
 *                 enum: ["en attente", "refusé", "accepté"]
 *                 description: Nouveau statut de la candidature
 *                 example: "accepté"
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: ["en attente", "refusé", "accepté"]
 *                 description: Nouveau statut de la candidature
 *                 example: "accepté"
 *     responses:
 *       200:
 *         description: Candidature mise à jour avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 email:
 *                   type: string
 *                   format: email
 *                   description: Email du candidat
 *                 offerId:
 *                   type: integer
 *                   description: ID de l'offre
 *                 status:
 *                   type: string
 *                   enum: ["en attente", "refusé", "accepté"]
 *                   description: Nouveau statut de la candidature
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *                   description: Date de mise à jour
 *       400:
 *         description: Statut invalide
 *       401:
 *         description: Non autorisé - Authentification requise
 *       403:
 *         description: Accès interdit - Vous devez être recruteur de l'organisation ou administrateur
 *       404:
 *         description: Candidature non trouvée
 *       500:
 *         description: Erreur interne du serveur
 */
router.put(
  "/:email/:offerId",
  authMiddleware,
  emailValidator,
  offerIdValidator,
  checkOfferAccess,
  async (req, res) => {
    try {
      const candidateEmail = req.params.email;
      const offerId = Number(req.params.offerId);
      const updatedCandidacy = await candidacyService.updateCandidacyStatus(
        candidateEmail,
        offerId,
        req.body.status
      );
      res.json(updatedCandidacy);
    } catch (error) {
      standardHandleErrors(res, error);
    }
  }
);

router.use(handleUploadError);

export { router as candidacyController };
