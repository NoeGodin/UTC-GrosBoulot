"use strict";

import url from "url";
import { Router } from "express";
import multer from "multer";
import { candidacyService } from "../services/candidacy.service.js";
import { offerService } from "../services/offer.service.js";
import { attachmentService } from "../services/attachments.service.js";
import {
  authMiddleware,
  adminAuthMiddleware,
} from "../middlewares/auth.middleware.js";
import {
  checkOfferAccess,
  checkCandidacyAccess,
  checkUserCandidaciesAccess,
} from "../middlewares/granular/candidacy.middleware.js";
import {
  configureMultipleUploads,
  handleUploadError,
  asyncUpload,
} from "../utils/file.js";

const router = Router();
const uploadMid = multer({ dest: 'uploads/' });

const handleErrors = (res, error) => {
  const status = error.message.includes("not found") ? 404 : 400;
  return res.status(status).render("error", { message: error.message });
};

router.get("/view/:email/:offerId", authMiddleware, checkCandidacyAccess, async (req, res) => {
  try {
    const email = req.params.email;
    const offerId = req.params.offerId;
    const [candidacy, offer] = await Promise.all(
      [candidacyService.getCandidacy(email, offerId), offerService.getOfferById(offerId)]
    );

    console.log(candidacy)

    if (!candidacy)
      throw Error("Pas de candidature pour cette offre.");

    res.status(200).render("008-2-NORMAL-candidacy_view", {
      email: email,
      offerId: offerId,
      offer: offer,
      attachments : candidacy.attachments,
      errorMessage: null
    });
  } catch (error) {
    handleErrors(res, error);
  }
});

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
      search,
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
    handleErrors(res, error);
  }
});

router.get("/form/:offerId", authMiddleware, async (req, res) => {
  try {
    const email = req.user.email;
    const id = Number(req.params.offerId);
    const offer = await offerService.getOfferById(id);
    const candidacy = await candidacyService.getCandidacy(email, id);
    if (candidacy)
      res.redirect("/candidacy/view/" + email + "/" + id);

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
 * /candidacy/delete/{email}/{offerId}:
 *   post:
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
router.post(
  "/delete/:email/:offerId",
  authMiddleware,
  checkCandidacyAccess,
  async (req, res) => {
    try {
      const candidateEmail = req.params.email;
      const offerId = Number(req.params.offerId);
      await candidacyService.deleteCandidacy(candidateEmail, offerId);
      res.redirect(url.format({
        pathname: "/candidacy/form",
        query: {
          success: "La candidature a bien été supprimé."
        }
      }));
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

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
router.post("/", authMiddleware, uploadMid.any(), async (req, res) => {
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

    const attachements = await Promise.all(files.map((f) =>
      attachmentService.createAttachment(userEmail, offerId, f)
    ));

    res.status(200).render("008-2-NORMAL-candidacy_view", {
      email: userEmail,
      offerId: offerId,
      offer: offer,
      attachments : attachements,
      errorMessage: null
    });
  } catch (error) {
    console.log("rror" + error)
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

export { router as candidacyController };
