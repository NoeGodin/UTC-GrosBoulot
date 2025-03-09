'use strict';

import { Router } from 'express';
import { Organisation } from '../entities/index.js';
import {checkProperties, listToString} from '../utils/helpers.js';

const router = Router();

// Mock database
const organisations = new Map();
//TODO : delete once the database is implemented
const organisation1 = new Organisation(123456789, "NoéCorp", "Eurl", "689, rue Bernadette Sanchez");
const organisation2 = new Organisation(987654321, "AaronCorp", "Sarl", "5, rue Marie Langlois");
organisations.set(organisation1.siren, organisation1);
organisations.set(organisation2.siren, organisation2);

/**
 * @swagger
 * /organisation:
 *   get:
 *     summary: Récupère toutes les organisations
 *     tags: [Organisations]
 *     responses:
 *       200:
 *         description: Liste des organisations
 */
router.get('/', async (req, res) => {
  const allOrganisations = Array.from(organisations.values()).map(org => org.toJSON());
  res.json(allOrganisations);
});

/**
 * @swagger
 * /organisation/{siren}:
 *   get:
 *     summary: Récupère une organisation par son SIREN
 *     tags: [Organisations]
 *     parameters:
 *       - in: path
 *         name: siren
 *         required: true
 *         schema:
 *           type: integer
 *         description: SIREN de l'organisation
 *     responses:
 *       200:
 *         description: Détails de l'organisation
 *       404:
 *         description: Organisation non trouvée
 */
router.get('/:siren', async (req, res) => {
  try {
    const organisation = organisations.get(Number(req.params.siren));

    if (!organisation) {
      return res.status(404).json({ message: 'Organisation not found' });
    }

    res.json(organisation.toJSON());
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
});

/**
 * @swagger
 * /organisation:
 *   post:
 *     summary: Crée une nouvelle organisation
 *     tags: [Organisations]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [siren, name, type, headOffice]
 *             properties:
 *               siren:
 *                 type: integer
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *               headOffice:
 *                 type: string
 *     responses:
 *       201:
 *         description: Organisation créée avec succès
 *       400:
 *         description: Champs requis manquants ou données invalides
 *       409:
 *         description: Organisation déjà existante
 */
router.post('/', async (req, res) => {
  const { siren, name, type, headOffice } = req.body;

  const value = checkProperties(req.body, ['siren', 'name', 'type', 'headOffice']);
  if (value) {
    const error = `Missing required field${value.length > 1? "s" : ""}: ${listToString(value)}`;
    return res.status(400).json({ message: error});
  }

  try {
    //TODO : logic to add organisation (siret rules...)
    if (organisations.has(siren)) {
      return res.status(409).json({ message: 'Organisation already exists' });
    }

    const newOrganisation = new Organisation(siren, name, type, headOffice);
    organisations.set(siren, newOrganisation);

    res.status(201).json(newOrganisation.toJSON());
  } catch (e) {
    return res.status(400).json({ message: e.message, stack: e.stack });
  }
});

/**
 * @swagger
 * /organisation/{siren}:
 *   put:
 *     summary: Met à jour une organisation existante
 *     tags: [Organisations]
 *     parameters:
 *       - in: path
 *         name: siren
 *         required: true
 *         schema:
 *           type: integer
 *         description: SIREN de l'organisation à mettre à jour
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *               headOffice:
 *                 type: string
 *     responses:
 *       200:
 *         description: Organisation mise à jour avec succès
 *       400:
 *         description: Données invalides
 *       404:
 *         description: Organisation non trouvée
 */
router.put('/:siren', async (req, res) => {
  try {
    //TODO : logic to add organisation (siret rules...)
      //update organisation
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
});

export { router as organisationController };
