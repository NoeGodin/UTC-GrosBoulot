'use strict';

import { Router } from 'express';
import {JobSheet, Offer} from '../entities/index.js';
import {checkProperties, listToString} from "../utils/helpers.js";

const router = Router();

// Mock database
const offers = new Map();
//TODO : delete once the database is implemented
const jobSheet1 = new JobSheet(1,"Développement d'une application web","cadre","Michel Raymond","cybersécurité","Compiègne","35 heures / semaine",{min: 30000, max: 35000}, "Trouve les vulnérabilités");
const jobSheet2 = new JobSheet(2,"Manager du business","ETAM","Maxime Jougla","manager","Arcueil","50 heures / semaine",{min: 10000, max: 120000}, "Motive les équipes et gère tes vaches");
const offer1 = new Offer(1, jobSheet1, "publiée", new Date("2025-12-31"),"CV, lettre de motivation, carte identité",3);
const offer2 = new Offer(2, jobSheet2, "expirée", new Date("2026-12-31"),"CV",1);
offers.set(offer1.id, offer1);
offers.set(offer2.id, offer2);

/**
 * @swagger
 * /offer:
 *   get:
 *     summary: Récupère toutes les offres
 *     tags: [Offres]
 *     responses:
 *       200:
 *         description: Liste des offres
 */
router.get('/', async (req, res) => {
  const allOffers = Array.from(offers.values()).map(org => org.toJSON());
  res.json(allOffers);
});

/**
 * @swagger
 * /offer/{id}:
 *   get:
 *     summary: Récupère une offre par son id
 *     tags: [Offres]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Id de l'offre
 *     responses:
 *       200:
 *         description: Détails de l'offre
 *       404:
 *         description: Offre non trouvée
 */
router.get('/:id', async (req, res) => {
  try {
    const offer = offers.get(Number(req.params.id));

    if (!offer) {
      return res.status(404).json({ message: 'offer not found' });
    }

    res.json(offer.toJSON());
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
});

/**
 * @swagger
 * /offer:
 *   post:
 *     summary: Crée une nouvelle offre
 *     tags: [Offres]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [jobSheet, status, endDate, requiredDocuments, numPositions]
 *             properties:
 *               jobSheet:
 *                 type: object
 *                 description: Fiche de poste associée à l'offre
 *                 required: [id, title, category, contactPerson, jobType, location, workHours, salary, description]
 *                 properties:
 *                   title:
 *                     type: string
 *                   category:
 *                     type: string
 *                   contactPerson:
 *                     type: string
 *                   jobType:
 *                     type: string
 *                   location:
 *                     type: string
 *                   workHours:
 *                     type: string
 *                   salary:
 *                     type: object
 *                     properties:
 *                       min:
 *                         type: number
 *                       max:
 *                         type: number
 *                   description:
 *                     type: string
 *               status:
 *                 type: string
 *                 enum: [publiée, expirée]
 *               endDate:
 *                 type: string
 *                 format: date
 *               requiredDocuments:
 *                 type: string
 *               numPositions:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Offre créée avec succès
 *       400:
 *         description: Champs requis manquants ou données invalides
 *       409:
 *         description: Offre avec cet ID déjà existante
 */
router.post('/', async (req, res) => {
  const { jobSheet, status, endDate, requiredDocuments, numPositions } = req.body;


  const value = checkProperties(req.body, ['jobSheet', 'status', 'endDate', 'requiredDocuments', 'numPositions']);
  if (value) {
    const error = `Mission required field${value.length > 1? "s" : ""}: ${listToString(value)}`;
    return res.status(400).json({ message: error});
  }

  const jobSheetValue = checkProperties(jobSheet,['title', 'category', 'contactPerson', 'jobType', 'location', 'workHours', 'salary', 'description']);
  if (jobSheetValue) {
    const error = `Mission required field${jobSheetValue.length > 1? "s" : ""}: ${listToString(jobSheetValue)}`;
    return res.status(400).json({ message: error});
  }

  try {
    //TODO : logic to add organisation (id, siret rules...)
    //TODO : change id logic
    const id = offers.size + 1;
    const newOffer = new Offer(id,jobSheet, status, endDate, requiredDocuments, numPositions);
    offers.set(id, newOffer);

    res.status(201).json(newOffer.toJSON());
  } catch (e) {
    return res.status(400).json({ message: e.message, stack: e.stack });
  }
});


/**
 * @swagger
 * /offer/{id}:
 *   put:
 *     summary: Met à jour une offre existante
 *     tags: [Offres]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'offre à mettre à jour
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               jobSheet:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                   title:
 *                     type: string
 *                   category:
 *                     type: string
 *                   contactPerson:
 *                     type: string
 *                   jobType:
 *                     type: string
 *                   location:
 *                     type: string
 *                   workHours:
 *                     type: string
 *                   salary:
 *                     type: object
 *                     properties:
 *                       min:
 *                         type: number
 *                       max:
 *                         type: number
 *                   description:
 *                     type: string
 *               status:
 *                 type: string
 *                 enum: [publiée, expirée]
 *               endDate:
 *                 type: string
 *                 format: date
 *               requiredDocuments:
 *                 type: string
 *               numPositions:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Offre mise à jour avec succès
 *       400:
 *         description: Données invalides
 *       404:
 *         description: Offre non trouvée
 */
router.put('/:id', async (req, res) => {
  try {
    //TODO : logic to add offer (siret rules...)
      //update offer
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
});

export { router as offerController };
