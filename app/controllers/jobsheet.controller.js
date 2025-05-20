"use strict";

import { Router } from "express";
import { jobSheetService } from "../services/jobsheet.service.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  checkOrganisationAccess,
  checkJobSheetAccessById,
  checkJobSheetUpdateAccess,
} from "../middlewares/granular/jobsheet.middleware.js";
const router = Router();

// Gérer les erreurs de manière cohérente
const handleErrors = (res, error) => {
  const status = error.message.includes("not found") ? 404 : 400;
  return res.status(status).json({ message: error.message });
};

/**
 * @swagger
 * /jobsheet:
 *   get:
 *     summary: Récupère toutes les fiches de poste
 *     tags: [Fiches de poste]
 *     responses:
 *       200:
 *         description: Liste des fiches de poste
 */
router.get("/", authMiddleware, async (req, res) => {
  try {
    const jobSheets = await jobSheetService.getAllJobSheets();
    res.json(jobSheets);
  } catch (error) {
    res.status(500).json({ message: "Database error occurred" });
  }
});

router.get(
  "/form",
  authMiddleware,
  checkOrganisationAccess,
  async (req, res) => {
    try {
      res.render("014-RECRUTEUR-ajouter_fiche_de_poste", {
        title: "Poster une fiche de poste",
        userType: "recruteur",
        organisation: req.user.recruiterOrganisationSiren,
      });
    } catch (error) {
      res.status(500).json({ message: "error occurred" });
    }
  },
);

/**
 * @swagger
 * /jobsheet/{id}:
 *   get:
 *     summary: Récupère une fiche de poste par son ID
 *     tags: [Fiches de poste]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la fiche de poste
 *     responses:
 *       200:
 *         description: Détails de la fiche de poste
 *       404:
 *         description: Fiche de poste non trouvée
 */
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const jobSheet = await jobSheetService.getJobSheetById(id);
    res.json(jobSheet);
  } catch (error) {
    handleErrors(res, error);
  }
});

/**
 * @swagger
 * /jobsheet:
 *   post:
 *     summary: Crée une nouvelle fiche de poste (recruteurs de l'organisation ou admin seulement)
 *     tags: [Fiches de poste]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [organisationSiren, title, positionStatus, manager, jobType, location, workRhythm, salaryRangeMin, salaryRangeMax, description]
 *             properties:
 *               organisationSiren:
 *                 type: integer
 *               title:
 *                 type: string
 *               positionStatus:
 *                 type: string
 *                 enum: ["cadre", "ETAM", "ouvrier", "stagiaire", "alternant", "apprenti", "intérimaire", "freelance", "indépendant", "auto-entrepreneur", "portage salarial", "volontaire", "bénévole", "service civique", "autre"]
 *                 description: Statut du poste (valeurs autorisées définies par l'enum position_status)
 *               manager:
 *                 type: string
 *               jobType:
 *                 type: string
 *               location:
 *                 type: string
 *               workRhythm:
 *                 type: string
 *               salaryRangeMin:
 *                 type: number
 *               salaryRangeMax:
 *                 type: number
 *                 properties:
 *                   min:
 *                     type: number
 *                   max:
 *                     type: number
 *               description:
 *                 type: string
 *     responses:
 *       201:
 *         description: Fiche de poste créée avec succès
 *       400:
 *         description: Champs requis manquants ou données invalides
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Vous devez être un recruteur de l'organisation ou un administrateur
 *       404:
 *         description: Organisation non trouvée
 */
router.post("/", authMiddleware, checkOrganisationAccess, async (req, res) => {
  try {
    const newJobSheet = await jobSheetService.createJobSheet(req.body);
    res.status(201).json(newJobSheet);
  } catch (error) {
    handleErrors(res, error);
  }
});

/**
 * @swagger
 * /jobsheet/{id}:
 *   put:
 *     summary: Met à jour une fiche de poste existante (recruteurs de l'organisation ou admin seulement)
 *     tags: [Fiches de poste]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la fiche de poste à mettre à jour
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               organisationSiren:
 *                 type: integer
 *               title:
 *                 type: string
 *               positionStatus:
 *                 type: string
 *                 enum: ["cadre", "ETAM", "ouvrier", "stagiaire", "alternant", "apprenti", "intérimaire", "freelance", "indépendant", "auto-entrepreneur", "portage salarial", "volontaire", "bénévole", "service civique", "autre"]
 *                 description: Statut du poste (valeurs autorisées définies par l'enum position_status)
 *               manager:
 *                 type: string
 *               jobType:
 *                 type: string
 *               location:
 *                 type: string
 *               workRhythm:
 *                 type: string
 *               salaryRangeMin:
 *                 type: number
 *               salaryRangeMax:
 *                 type: number
 *                 properties:
 *                   min:
 *                     type: number
 *                   max:
 *                     type: number
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Fiche de poste mise à jour avec succès
 *       400:
 *         description: Données invalides
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Vous devez être un recruteur de l'organisation ou un administrateur
 *       404:
 *         description: Fiche de poste non trouvée
 */
router.put(
  "/:id",
  authMiddleware,
  checkJobSheetUpdateAccess,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const updatedJobSheet = await jobSheetService.updateJobSheet(
        id,
        req.body,
      );
      res.json(updatedJobSheet);
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

/**
 * @swagger
 * /jobsheet/{id}:
 *   delete:
 *     summary: Supprime une fiche de poste (recruteurs de l'organisation ou admin seulement)
 *     tags: [Fiches de poste]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la fiche de poste à supprimer
 *     responses:
 *       200:
 *         description: Fiche de poste supprimée avec succès
 *       400:
 *         description: Suppression impossible, des offres sont liées à cette fiche
 *       401:
 *         description: Non authentifié
 *       403:
 *         description: Non autorisé - Vous devez être un recruteur de l'organisation ou un administrateur
 *       404:
 *         description: Fiche de poste non trouvée
 */
router.delete(
  "/:id",
  authMiddleware,
  checkJobSheetAccessById,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      await jobSheetService.deleteJobSheet(id);
      res.json({ message: "Job sheet deleted successfully" });
    } catch (error) {
      handleErrors(res, error);
    }
  },
);

export { router as jobSheetController };
