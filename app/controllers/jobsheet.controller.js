"use strict";

import { Router } from "express";
import { jobSheetService } from "../services/jobsheet.service.js";

const router = Router();
//TODO : rendre l'endpoint recruiteur uniquement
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
router.get("/", async (req, res) => {
  try {
    const jobSheets = await jobSheetService.getAllJobSheets(req.pool);
    res.json(jobSheets);
  } catch (error) {
    res.status(500).json({ message: "Database error occurred" });
  }
});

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
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const jobSheet = await jobSheetService.getJobSheetById(id, req.pool);
    res.json(jobSheet);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /jobsheet:
 *   post:
 *     summary: Crée une nouvelle fiche de poste
 *     tags: [Fiches de poste]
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
 *       404:
 *         description: Organisation non trouvée
 */
router.post("/", async (req, res) => {
  try {
    const newJobSheet = await jobSheetService.createJobSheet(
      req.body,
      req.pool,
    );
    res.status(201).json(newJobSheet);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /jobsheet/{id}:
 *   put:
 *     summary: Met à jour une fiche de poste existante
 *     tags: [Fiches de poste]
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
 *       404:
 *         description: Fiche de poste non trouvée
 */
router.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const updatedJobSheet = await jobSheetService.updateJobSheet(
      id,
      req.body,
      req.pool,
    );
    res.json(updatedJobSheet);
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

/**
 * @swagger
 * /jobsheet/{id}:
 *   delete:
 *     summary: Supprime une fiche de poste
 *     tags: [Fiches de poste]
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
 *       404:
 *         description: Fiche de poste non trouvée
 */
router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    await jobSheetService.deleteJobSheet(id, req.pool);
    res.json({ message: "Job sheet deleted successfully" });
  } catch (error) {
    const status = error.message.includes("not found") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
});

export { router as jobSheetController };
