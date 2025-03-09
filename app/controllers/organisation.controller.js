'use strict';

import { Router } from 'express';
import { Organisation } from '../entities/index.js';
import { checkProperties, listToString } from '../utils/helpers.js';

const router = Router();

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
  try {
    const client = await req.pool.connect();
    try {
      const result = await client.query('SELECT * FROM organisations');
      const organisations = result.rows.map(row => new Organisation(
        row.siren,
        row.name,
        row.type,
        row.head_office
      ).toJSON());

      res.json(organisations);
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error fetching organisations:', error);
    res.status(500).json({ message: 'Database error occurred' });
  }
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
    const siren = Number(req.params.siren);

    const client = await req.pool.connect();
    try {
      const result = await client.query(
        'SELECT * FROM organisations WHERE siren = $1',
        [siren]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ message: 'Organisation not found' });
      }

      const row = result.rows[0];
      const organisation = new Organisation(
        row.siren,
        row.name,
        row.type,
        row.head_office
      );

      res.json(organisation.toJSON());
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error fetching organisation:', error);
    return res.status(400).json({ message: error.message });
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

  const missingFields = checkProperties(req.body, ['siren', 'name', 'type', 'headOffice']);
  if (missingFields) {
    const error = `Missing required field${missingFields.length > 1 ? "s" : ""}: ${listToString(missingFields)}`;
    return res.status(400).json({ message: error });
  }

  try {
    const client = await req.pool.connect();
    try {
      // Check if organisation already exists
      const checkResult = await client.query(
        'SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = $1)',
        [siren]
      );

      if (checkResult.rows[0].exists) {
        return res.status(409).json({ message: 'Organisation already exists' });
      }

      // Create new organisation
      const newOrganisation = new Organisation(siren, name, type, headOffice);

      const insertResult = await client.query(
        'INSERT INTO organisations (siren, name, type, head_office) VALUES ($1, $2, $3, $4) RETURNING *',
        [siren, name, type, headOffice]
      );

      res.status(201).json(newOrganisation.toJSON());
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error creating organisation:', error);
    return res.status(400).json({ message: error.message });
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
    const siren = Number(req.params.siren);
    const { name, type, headOffice } = req.body;

    // Check if at least one field to update is provided
    if (!name && !type && !headOffice) {
      return res.status(400).json({ message: 'No fields to update provided' });
    }

    const client = await req.pool.connect();
    try {
      // Check if organisation exists
      const checkResult = await client.query(
        'SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = $1)',
        [siren]
      );

      if (!checkResult.rows[0].exists) {
        return res.status(404).json({ message: 'Organisation not found' });
      }

      // Build update query dynamically based on provided fields
      let updateQuery = 'UPDATE organisations SET ';
      const queryParams = [];
      const updateFields = [];

      if (name) {
        queryParams.push(name);
        updateFields.push(`name = $${queryParams.length}`);
      }

      if (type) {
        queryParams.push(type);
        updateFields.push(`type = $${queryParams.length}`);
      }

      if (headOffice) {
        queryParams.push(headOffice);
        updateFields.push(`head_office = $${queryParams.length}`);
      }

      updateQuery += updateFields.join(', ');
      queryParams.push(siren);
      updateQuery += ` WHERE siren = $${queryParams.length} RETURNING *`;

      const result = await client.query(updateQuery, queryParams);

      const updatedRow = result.rows[0];
      const updatedOrganisation = new Organisation(
        updatedRow.siren,
        updatedRow.name,
        updatedRow.type,
        updatedRow.head_office
      );

      res.json(updatedOrganisation.toJSON());
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error updating organisation:', error);
    return res.status(400).json({ message: error.message });
  }
});

/**
 * @swagger
 * /organisation/{siren}:
 *   delete:
 *     summary: Supprime une organisation
 *     tags: [Organisations]
 *     parameters:
 *       - in: path
 *         name: siren
 *         required: true
 *         schema:
 *           type: integer
 *         description: SIREN de l'organisation à supprimer
 *     responses:
 *       200:
 *         description: Organisation supprimée avec succès
 *       404:
 *         description: Organisation non trouvée
 */
router.delete('/:siren', async (req, res) => {
  try {
    const siren = Number(req.params.siren);

    const client = await req.pool.connect();
    try {
      // Check if organisation exists
      const checkResult = await client.query(
        'SELECT EXISTS(SELECT 1 FROM organisations WHERE siren = $1)',
        [siren]
      );

      if (!checkResult.rows[0].exists) {
        return res.status(404).json({ message: 'Organisation not found' });
      }

      // Delete the organisation
      await client.query('DELETE FROM organisations WHERE siren = $1', [siren]);

      res.json({ message: 'Organisation deleted successfully' });
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error deleting organisation:', error);
    return res.status(400).json({ message: error.message });
  }
});

export { router as organisationController };