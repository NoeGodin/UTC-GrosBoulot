'use strict';

import { Router } from 'express';
import { Organisation } from '../entities/index.js';

const router = Router();

// Mock database
const organisations = new Map();
//TODO : delete once the database is implemented
const organisation1 = new Organisation(123456789, "NoéCorp", "Eurl", "689, rue Bernadette Sanchez");
const organisation2 = new Organisation(987654321, "AaronCorp", "Sarl", "5, rue Marie Langlois");
organisations.set(organisation1.siren, organisation1);
organisations.set(organisation2.siren, organisation2);

router.get('/', async (req, res) => {
  const allOrganisations = Array.from(organisations.values()).map(org => org.toJSON());
  res.json(allOrganisations);
});

router.get('/:id', async (req, res) => {
  try {
    const organisation = organisations.get(Number(req.params.id));

    if (!organisation) {
      return res.status(404).json({ message: 'Organisation not found' });
    }

    res.json(organisation.toJSON());
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
});

router.post('/', async (req, res) => {
  const { siren, name, type, headOffice } = req.body;

  if (!siren || !name || !type || !headOffice) {
    return res.status(400).json({ message: 'Missing required fields: siren, name, type, headOffice' });
  }

  try {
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

router.put('/:siren', async (req, res) => {
  try {
      //update organisation
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
});

export { router as organisationController };
