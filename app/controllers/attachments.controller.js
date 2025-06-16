"use strict";

import { Router } from "express";
import zip from "express-zip";
import multer from "multer";
import { attachmentService } from "../services/attachments.service.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  checkAttachmentAccessByOfferAndUser,
  checkAttachmentAccessById,
  checkAttachmentOwnership,
} from "../middlewares/granular/attachment.middleware.js";
import {
  emailValidator,
  offerIdValidator,
  standardHandleErrors,
} from "../utils/helpers.js";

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
 *     summary: Récupère les pièces jointes d'un utilisateur pour une offre spécifique
 *     description: Retourne la liste des pièces jointes soumises par un utilisateur pour une offre donnée. Accessible au propriétaire des fichiers ou aux recruteurs autorisés.
 *     tags: [Pièces jointes]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: offerId
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de l'offre d'emploi
 *         example: 123
 *       - in: path
 *         name: email
 *         required: true
 *         schema:
 *           type: string
 *           format: email
 *         description: Email de l'utilisateur candidat
 *         example: "candidat@example.com"
 *     responses:
 *       200:
 *         description: Liste des pièces jointes récupérée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                     description: ID unique de la pièce jointe
 *                     example: 456
 *                   email:
 *                     type: string
 *                     format: email
 *                     description: Email du propriétaire du fichier
 *                     example: "candidat@example.com"
 *                   offerId:
 *                     type: integer
 *                     description: ID de l'offre associée
 *                     example: 123
 *                   filename:
 *                     type: string
 *                     description: Nom du fichier stocké sur le serveur
 *                     example: "1234567890_cv.pdf"
 *                   originalname:
 *                     type: string
 *                     description: Nom original du fichier
 *                     example: "cv_john_doe.pdf"
 *                   mimetype:
 *                     type: string
 *                     description: Type MIME du fichier
 *                     example: "application/pdf"
 *                   size:
 *                     type: integer
 *                     description: Taille du fichier en octets
 *                     example: 524288
 *                   path:
 *                     type: string
 *                     description: Chemin de stockage du fichier
 *                     example: "uploads/1234567890_cv.pdf"
 *                   createdAt:
 *                     type: string
 *                     format: date-time
 *                     description: Date de téléchargement
 *                   updatedAt:
 *                     type: string
 *                     format: date-time
 *                     description: Date de dernière modification
 *       401:
 *         description: Non autorisé - Authentification requise
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Accès interdit - Vous ne pouvez voir que vos propres fichiers ou ceux de votre organisation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Utilisateur ou offre non trouvé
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
router.get(
  "/offer/:offerId/user/:email",
  offerIdValidator,
  emailValidator,
  authMiddleware,
  checkAttachmentAccessByOfferAndUser,
  async (req, res) => {
    try {
      const userEmail = req.params.email;
      const offerId = Number(req.params.offerId);

      const attachments = await attachmentService.getAttachmentsByUserAndOffer(
        userEmail,
        offerId
      );

      res.zip(attachments, `${userEmail}-${offerId}.zip`);
    } catch (error) {
      standardHandleErrors(res, error);
    }
  }
);

/**
 * @swagger
 * /attachment/{id}:
 *   get:
 *     summary: Récupère les métadonnées d'une pièce jointe par son ID
 *     description: Retourne les informations détaillées d'une pièce jointe spécifique. Accessible au propriétaire du fichier ou aux recruteurs autorisés.
 *     tags: [Pièces jointes]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de la pièce jointe
 *         example: 456
 *     responses:
 *       200:
 *         description: Métadonnées de la pièce jointe récupérées avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   description: ID unique de la pièce jointe
 *                   example: 456
 *                 email:
 *                   type: string
 *                   format: email
 *                   description: Email du propriétaire du fichier
 *                   example: "candidat@example.com"
 *                 offerId:
 *                   type: integer
 *                   description: ID de l'offre associée
 *                   example: 123
 *                 filename:
 *                   type: string
 *                   description: Nom du fichier stocké sur le serveur
 *                   example: "1234567890_cv.pdf"
 *                 originalname:
 *                   type: string
 *                   description: Nom original du fichier
 *                   example: "cv_john_doe.pdf"
 *                 mimetype:
 *                   type: string
 *                   description: Type MIME du fichier
 *                   example: "application/pdf"
 *                 size:
 *                   type: integer
 *                   description: Taille du fichier en octets
 *                   example: 524288
 *                 path:
 *                   type: string
 *                   description: Chemin de stockage du fichier
 *                   example: "uploads/1234567890_cv.pdf"
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                   description: Date de téléchargement
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *                   description: Date de dernière modification
 *       401:
 *         description: Non autorisé - Authentification requise
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Accès interdit - Vous ne pouvez voir que vos propres fichiers ou ceux de votre organisation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Pièce jointe non trouvée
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
  }
);

/**
 * @swagger
 * /attachment/download/{id}:
 *   get:
 *     summary: Télécharge une pièce jointe
 *     description: Permet de télécharger le fichier physique d'une pièce jointe. Accessible au propriétaire du fichier ou aux recruteurs autorisés.
 *     tags: [Pièces jointes]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de la pièce jointe à télécharger
 *         example: 456
 *     responses:
 *       200:
 *         description: Fichier téléchargé avec succès
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *           image/jpeg:
 *             schema:
 *               type: string
 *               format: binary
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 *           application/msword:
 *             schema:
 *               type: string
 *               format: binary
 *           application/vnd.openxmlformats-officedocument.wordprocessingml.document:
 *             schema:
 *               type: string
 *               format: binary
 *         headers:
 *           Content-Disposition:
 *             schema:
 *               type: string
 *               description: Nom du fichier à télécharger
 *               example: "attachment; filename=\"cv_john_doe.pdf\""
 *           Content-Type:
 *             schema:
 *               type: string
 *               description: Type MIME du fichier
 *               example: "application/pdf"
 *           Content-Length:
 *             schema:
 *               type: integer
 *               description: Taille du fichier en octets
 *               example: 524288
 *       401:
 *         description: Non autorisé - Authentification requise
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Accès interdit - Vous ne pouvez télécharger que vos propres fichiers ou ceux de votre organisation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Pièce jointe non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       500:
 *         description: Erreur lors du téléchargement (fichier manquant sur le disque)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
router.get(
  "/download/:id",
  authMiddleware,
  checkAttachmentAccessById,
  async (req, res) => {
    try {
      // Utilise l'attachment déjà récupéré par le middleware
      const attachment = req.attachment;
      res.download(attachment.path, attachment.name);
    } catch (error) {
      handleErrors(res, error);
    }
  }
);

/**
 * @swagger
 * /attachment/{id}:
 *   delete:
 *     summary: Supprime une pièce jointe (Propriétaire seulement)
 *     description: Permet au propriétaire d'un fichier de le supprimer définitivement du système et du stockage
 *     tags: [Pièces jointes]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: ID de la pièce jointe à supprimer
 *         example: 456
 *     responses:
 *       200:
 *         description: Pièce jointe supprimée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Attachment deleted successfully"
 *       401:
 *         description: Non autorisé - Authentification requise
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Accès interdit - Vous devez être le propriétaire du fichier
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       404:
 *         description: Pièce jointe non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       500:
 *         description: Erreur lors de la suppression du fichier
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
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
  }
);

/**
 * @swagger
 * components:
 *   responses:
 *     MulterError:
 *       description: Erreur lors du téléchargement de fichier
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               message:
 *                 type: string
 *             examples:
 *               fileTooLarge:
 *                 summary: Fichier trop volumineux
 *                 value:
 *                   message: "Le fichier est trop volumineux. Maximum 5MB."
 *               uploadError:
 *                 summary: Erreur de téléchargement
 *                 value:
 *                   message: "Erreur de téléchargement: LIMIT_UNEXPECTED_FILE"
 */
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
