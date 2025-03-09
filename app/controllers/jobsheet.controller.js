'use strict';

import { Router } from 'express';
import {JobSheet, Organisation} from '../entities/index.js';
import { checkProperties, listToString } from '../utils/helpers.js';

const router = Router();

// Mock database
const jobSheets = new Map();
const organisations = new Map();

// TODO: Delete once the database is implemented
const organisation1 = new Organisation(123456789, "NoéCorp", "Eurl", "689, rue Bernadette Sanchez");
const organisation2 = new Organisation(987654321, "AaronCorp", "Sarl", "5, rue Marie Langlois");
const jobSheet1 = new JobSheet(1, 123456789, "Développement d'une application web", "cadre", "Michel Raymond", "cybersécurité", "Compiègne", "35 heures / semaine", { min: 30000, max: 35000 }, "Trouve les vulnérabilités");
const jobSheet2 = new JobSheet(2, 987654321, "Manager du business", "ETAM", "Maxime Jougla", "manager", "Arcueil", "50 heures / semaine", { min: 10000, max: 120000 }, "Motive les équipes et gère tes vaches");
jobSheets.set(jobSheet1.id, jobSheet1);
jobSheets.set(jobSheet2.id, jobSheet2);
organisations.set(organisation1.siren, organisation1);
organisations.set(organisation2.siren, organisation2);

/**
 * @swagger
 * /jobsheet:
 *   get:
 *     summary: Récupère toutes les fiches de poste
 *     tags: [JobSheets]
 *     responses:
 *       200:
 *         description: Liste des fiches de poste
 */
router.get('/', async (req, res) => {
  const allJobSheets = Array.from(jobSheets.values()).map(js => js.toJSON());
  res.json(allJobSheets);
});

/**
 * @swagger
 * /jobsheet/{id}:
 *   get:
 *     summary: Récupère une fiche de poste par son id
 *     tags: [JobSheets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Id de la fiche de poste
 *     responses:
 *       200:
 *         description: Détails de la fiche de poste
 *       404:
 *         description: Fiche de poste non trouvée
 */
router.get('/:id', async (req, res) => {
  try {
    const jobSheet = jobSheets.get(Number(req.params.id));

    if (!jobSheet) {
      return res.status(404).json({ message: 'Job sheet not found' });
    }

    res.json(jobSheet.toJSON());
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
});

/**
 * @swagger
 * /jobsheet:
 *   post:
 *     summary: Crée une nouvelle fiche de poste
 *     tags: [JobSheets]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [organisationSiren, title, positionStatus, manager, jobType, location, workRhythm, salaryRange, description]
 *             properties:
 *               organisationSiren:
 *                 type: integer
 *               title:
 *                 type: string
 *               positionStatus:
 *                 type: string
 *               manager:
 *                 type: string
 *               jobType:
 *                 type: string
 *               location:
 *                 type: string
 *               workRhythm:
 *                 type: string
 *               salaryRange:
 *                 type: object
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
 */
router.post('/', async (req, res) => {
  const { organisationSiren, title, positionStatus, manager, jobType, location, workRhythm, salaryRange, description } = req.body;
  const requiredFields = ['organisationSiren', 'title', 'positionStatus', 'manager', 'jobType', 'location', 'workRhythm', 'salaryRange', 'description'];
  const missingFields = checkProperties(req.body, requiredFields);

  if (missingFields) {
    const error = `Missing required field${missingFields.length > 1 ? 's' : ''}: ${listToString(missingFields)}`;
    return res.status(400).json({ message: error });
  }

  try {
    //TODO : chance once the database is implemented
    const organisation = organisations.get(Number(organisationSiren));

    if (!organisation) {
      return res.status(404).json({ message: 'Organisation not found' });
    }
    //TODO : chance once the database is implemented
    const id = jobSheets.size + 1;
    const newJobSheet = new JobSheet(id, organisationSiren, title, positionStatus, manager, jobType, location, workRhythm, salaryRange, description);

    jobSheets.set(id, newJobSheet);

    res.status(201).json(newJobSheet.toJSON());
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
});

export { router as jobSheetController };
