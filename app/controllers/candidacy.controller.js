"use strict";

import { Router } from "express";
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

// Gérer les erreurs de manière cohérente
const handleErrors = (res, error) => {
  const status = error.message.includes("not found") ? 404 : 400;
  return res.status(status).json({ message: error.message });
};

router.get("/form", authMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const search = req.query.search || "";

    const result = await candidacyService.getCandidaciesByUserPaginated(
      req.user.email,
      page,
      limit,
      search,
    );

    res.render("009-NORMAL-mes_candidatures", {
      candidacies: result.candidacies,
      currentPage: result.currentPage,
      totalPages: result.totalPages,
      search: result.search,
    });
  } catch (error) {
    res.status(500).render("error", { message: "Database error occurred" });
  }
});

router.get("/form/:offerId", authMiddleware, async (req, res) => {
  try {
    const email = req.user.email;
    const id = Number(req.params.offerId);
    const offer = await offerService.getOfferById(id);
    const candidacy = await candidacyService.getCandidacy(email, id);
    let existingAttachments = [];
    if (candidacy) {
      existingAttachments =
        await attachmentService.getAttachmentsByUserAndOffer(email, id);

      if (existingAttachments.length > 0) {
        const attachmentMap = {};
        existingAttachments.forEach((attachment, index) => {
          attachmentMap[index] = attachment;
        });
        existingAttachments = attachmentMap;
      }
    }

    res.render("008-NORMAL-candidacy", {
      offer: offer,
      is_draft: !candidacy || candidacy.status === "brouillon",
      existingAttachments: existingAttachments,
      errorMessage: null,
    });
  } catch (error) {
    res.render("008-NORMAL-candidacy", {
      offer: {},
      is_draft: true,
      existingAttachments: {},
      errorMessage: error.message,
    });
  }
});

/**
 * Route pour télécharger des pièces jointes pour une candidature
 */
router.post("/upload", authMiddleware, async (req, res) => {
  let candidacy = null;

  try {
    const email = req.user.email;
    const offerId = 3;
    console.log(offerId);
    const action = req.body.action || "submit";
    const offer = await offerService.getOfferById(offerId);
    if (!offer) {
      throw new Error("Offre non trouvée");
    }

    const candidacyStatus = action === "save" ? "brouillon" : "en attente";
    candidacy = await candidacyService.getCandidacy(email, offerId);

    if (!candidacy) {
      await candidacyService.createCandidacy({
        email,
        offerId,
        status: candidacyStatus,
      });
    } else if (candidacy.status !== candidacyStatus) {
      // Mettre à jour le statut
      await candidacyService.updateCandidacyStatus(
        email,
        offerId,
        candidacyStatus,
      );
    }

    // Configurer le middleware d'upload
    const uploadMiddleware = configureMultipleUploads(
      offer.numberOfRequestedPieces,
    );

    // Traiter l'upload de fichiers
    try {
      await asyncUpload(uploadMiddleware)(req, res);
    } catch (uploadError) {
      return handleUploadError(uploadError, req, res);
    }

    // Traiter chaque fichier téléchargé
    const uploadPromises = [];

    if (req.files) {
      for (const fieldName in req.files) {
        const file = req.files[fieldName][0]; // Prendre le premier fichier de chaque champ

        // Créer la pièce jointe
        const attachmentData = {
          emailUser: email,
          offerId: offerId,
        };

        uploadPromises.push(
          attachmentService.createAttachment(attachmentData, file),
        );
      }

      // Attendre que tous les fichiers soient traités
      await Promise.all(uploadPromises);
    }

    // Vérifier si tous les documents requis sont présents pour la soumission
    if (action === "submit") {
      const attachments = await attachmentService.getAttachmentsByUserAndOffer(
        email,
        offerId,
      );

      if (attachments.length < offer.numberOfRequestedPieces) {
        // S'il manque des pièces jointes, rester en brouillon
        await candidacyService.updateCandidacyStatus(
          email,
          offerId,
          "brouillon",
        );

        return res.render("008-NORMAL-candidacy", {
          offer: offer,
          is_draft: true,
          existingAttachments: attachments.reduce((map, attachment, index) => {
            map[index] = attachment;
            return map;
          }, {}),
          errorMessage:
            "Veuillez fournir toutes les pièces jointes requises avant de soumettre votre candidature.",
        });
      }
    }

    if (action === "save") {
      res.redirect(`/candidacy/form/${offerId}`);
    } else {
      res.redirect("/candidacy/form");
    }
  } catch (error) {
    console.error("Erreur lors du traitement des fichiers:", error);

    // Récupérer l'offre pour réafficher le formulaire
    let offer = {};
    try {
      if (req.body.offerId) {
        offer = await offerService.getOfferById(Number(req.body.offerId));
      }
    } catch (e) {
      console.error("Erreur lors de la récupération de l'offre:", e);
    }

    // Récupérer les pièces jointes existantes
    let existingAttachments = {};
    try {
      if (req.user && req.body.offerId) {
        const attachments =
          await attachmentService.getAttachmentsByUserAndOffer(
            req.user.email,
            Number(req.body.offerId),
          );

        attachments.forEach((attachment, index) => {
          existingAttachments[index] = attachment;
        });
      }
    } catch (e) {
      console.error("Erreur lors de la récupération des pièces jointes:", e);
    }

    res.render("008-NORMAL-candidacy", {
      offer: offer,
      is_draft: true,
      existingAttachments: existingAttachments,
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
    res.render("008-NORMAL-candidacy", {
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
