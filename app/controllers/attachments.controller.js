"use strict";

import { Router } from "express";
import { attachmentService } from "../services/attachments.service.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { upload } from "../utils/file.js";
import {
  checkAttachmentAccessByOfferAndUser,
  checkAttachmentAccessById,
  checkAttachmentOwnership,
} from "../middlewares/granular/attachment.middleware.js";

const router = Router();

// Gérer les erreurs de manière cohérente
const handleErrors = (res, error) => {
  const status = error.message.includes("not found") ? 404 : 500;
  return res.status(status).json({ message: error.message });
};

/**
 * @swagger
 * /attachment/offer/{offerId}/user/{email}:
 *   get:
 *     summary: Récupère les pièces jointes d'un utilisateur pour une offre spécifique (propriétaire ou recruteur autorisé seulement)
 *     tags: [Pièces jointes]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'offre
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *         description: Email de l'utilisateur
 *     responses:
 *       200:
 *         description: Liste des pièces jointes
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Accès refusé
 *       404:
 *         description: Utilisateur ou offre non trouvé
 */
router.get(
  "/offer/:offerId/user/:email",
  authMiddleware,
  checkAttachmentAccessByOfferAndUser,
  async (req, res) => {
    try {
      const userEmail = req.params.email;
      const offerId = Number(req.params.offerId);

      const attachments = await attachmentService.getAttachmentsByUserAndOffer(
        userEmail,
        offerId,
      );
      res.json(attachments);
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

/**
 * @swagger
 * /attachment/{id}:
 *   get:
 *     summary: Récupère une pièce jointe par son ID (propriétaire ou recruteur autorisé seulement)
 *     tags: [Pièces jointes]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la pièce jointe
 *     responses:
 *       200:
 *         description: Détails de la pièce jointe
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Accès refusé
 *       404:
 *         description: Pièce jointe non trouvée
 */
router.get(
  "/:id",
  authMiddleware,
  checkAttachmentAccessById,
  async (req, res) => {
    try {
      const attachment = req.attachment;
      res.json(attachment);
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

/**
 * @swagger
 * /attachment/download/{id}:
 *   get:
 *     summary: Télécharge une pièce jointe (propriétaire ou recruteur autorisé seulement)
 *     tags: [Pièces jointes]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la pièce jointe
 *     responses:
 *       200:
 *         description: Fichier téléchargé
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Accès refusé
 *       404:
 *         description: Pièce jointe non trouvée
 */
router.get(
  "/download/:id",
  authMiddleware,
  checkAttachmentAccessById,
  async (req, res) => {
    try {
      // Utiliser l'attachment déjà récupéré par le middleware
      const attachment = req.attachment;
      res.download(attachment.path, attachment.name);
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

/**
 * @swagger
 * /attachment:
 *   post:
 *     summary: Téléverse une nouvelle pièce jointe pour une offre
 *     tags: [Pièces jointes]
 *     security:
 *       - BearerAuth: []
 *     consumes:
 *       - multipart/form-data
 *     parameters:
 *       - in: formData
 *         name: file
 *         type: file
 *         required: true
 *         description: Fichier à téléverser (PDF, DOC, DOCX, JPEG, PNG)
 *       - in: formData
 *         name: offerId
 *         type: integer
 *         required: true
 *         description: ID de l'offre
 *     responses:
 *       201:
 *         description: Pièce jointe créée avec succès
 *       400:
 *         description: Données invalides ou fichier manquant
 *       401:
 *         description: Non authentifié
 *       404:
 *         description: Utilisateur, offre ou candidature non trouvé
 */
router.post("/", authMiddleware, upload.single("file"), async (req, res) => {
  try {
    const userEmail = req.user.email;
    const { offerId } = req.body;

    if (!offerId) {
      return res.status(400).json({ message: "Offer ID is required" });
    }

    const attachmentData = {
      emailUser: userEmail,
      offerId: Number(offerId),
    };

    const newAttachment = await attachmentService.createAttachment(
      attachmentData,
      req.file,
    );

    res.status(201).json(newAttachment);
  } catch (error) {
    let status = 400;
    if (error.message.includes("not found")) {
      status = 404;
    }
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /attachment/{id}:
 *   delete:
 *     summary: Supprime une pièce jointe (propriétaire seulement)
 *     tags: [Pièces jointes]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la pièce jointe
 *     responses:
 *       200:
 *         description: Pièce jointe supprimée avec succès
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Vous devez être le propriétaire
 *       404:
 *         description: Pièce jointe non trouvée
 */
router.delete(
  "/:id",
  authMiddleware,
  checkAttachmentOwnership,
  async (req, res) => {
    try {
      const attachmentId = Number(req.params.id);
      await attachmentService.deleteAttachment(attachmentId);
      res.json({ message: "Attachment deleted successfully" });
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ message: "Le fichier est trop volumineux. Maximum 5MB." });
    }
    return res
      .status(400)
      .json({ message: `Erreur de téléchargement: ${err.message}` });
  } else if (err) {
    return res.status(400).json({ message: err.message });
  }
  next();
});

export { router as attachmentController };
