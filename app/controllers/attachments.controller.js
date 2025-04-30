"use strict";

import { Router } from "express";
import { attachmentService } from "../services/attachments.service.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import multer from "multer";
import path from "path";
import fs from "fs";

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(process.cwd(), "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    //sous-dossier utilisateur/offre
    const userDir = path.join(
      uploadDir,
      req.user.email,
      req.body.offerId.toString(),
    );
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    cb(null, userDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  },
});

const fileFilter = (req, file, cb) => {
  // fichiers accepées
  const allowedTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/jpeg",
    "image/png",
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        "Type de fichier non autorisé. Seuls PDF, DOC, DOCX, JPEG et PNG sont acceptés.",
      ),
      false,
    );
  }
};

// taille max
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

const router = Router();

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
router.get("/offer/:offerId/user/:email", authMiddleware, async (req, res) => {
  try {
    const offerId = Number(req.params.offerId);
    const userEmail = req.params.email;
    const requestingUserEmail = req.user.email;
    const isAdmin = req.user.isAdmin;

    const isOwner = userEmail === requestingUserEmail;

    if (!isOwner && !isAdmin) {
      const isAuthorizedRecruiter =
        await attachmentService.isRecruiterAuthorizedForOffer(
          requestingUserEmail,
          offerId,
          req.pool,
        );

      if (!isAuthorizedRecruiter) {
        return res.status(403).json({
          message:
            "Access denied. You must be the owner, a recruiter of the organization, or an admin.",
        });
      }
    }

    const attachments = await attachmentService.getAttachmentsByUserAndOffer(
      userEmail,
      offerId,
      req.pool,
    );
    res.json(attachments);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 500;
    return res.status(status).json({ message: error.message });
  }
});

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
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const attachmentId = Number(req.params.id);
    const requestingUserEmail = req.user.email;
    const isAdmin = req.user.isAdmin;

    const attachment = await attachmentService.getAttachmentById(
      attachmentId,
      req.pool,
    );

    const isOwner = attachment.emailUser === requestingUserEmail;

    if (!isOwner && !isAdmin) {
      const isAuthorizedRecruiter =
        await attachmentService.isRecruiterAuthorizedForOffer(
          requestingUserEmail,
          attachment.offerId,
          req.pool,
        );

      if (!isAuthorizedRecruiter) {
        return res.status(403).json({
          message:
            "Access denied. You must be the owner, a recruiter of the organization, or an admin.",
        });
      }
    }

    res.json(attachment);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 500;
    return res.status(status).json({ message: error.message });
  }
});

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
router.get("/download/:id", authMiddleware, async (req, res) => {
  try {
    const attachmentId = Number(req.params.id);
    const requestingUserEmail = req.user.email;
    const isAdmin = req.user.isAdmin;

    const attachment = await attachmentService.getAttachmentById(
      attachmentId,
      req.pool,
    );

    const isOwner = attachment.emailUser === requestingUserEmail;

    if (!isOwner && !isAdmin) {
      const isAuthorizedRecruiter =
        await attachmentService.isRecruiterAuthorizedForOffer(
          requestingUserEmail,
          attachment.offerId,
          req.pool,
        );

      if (!isAuthorizedRecruiter) {
        return res.status(403).json({
          message:
            "Access denied. You must be the owner, a recruiter of the organization, or an admin.",
        });
      }
    }

    res.download(attachment.path, attachment.name);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 500;
    return res.status(status).json({ message: error.message });
  }
});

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
      req.pool,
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
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const attachmentId = Number(req.params.id);
    const userEmail = req.user.email;
    const isAdmin = req.user.isAdmin;

    const isOwner = await attachmentService.isAttachmentOwner(
      userEmail,
      attachmentId,
      req.pool,
    );

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: "Access denied. You must be the owner of this attachment.",
      });
    }

    await attachmentService.deleteAttachment(attachmentId, req.pool);
    res.json({ message: "Attachment deleted successfully" });
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 500;
    return res.status(status).json({ message: error.message });
  }
});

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
