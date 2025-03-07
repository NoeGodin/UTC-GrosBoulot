'use strict';

import { Router } from 'express';

const router = Router();

router.get('/', async (req, res) => {
  res.json("organisations");
});

router.get('/:id', async (req, res) => {
  try {
    const organisation = "organisation"+req.params.id;

    if (!organisation) {
      return res.status(404).json({ message: 'organisation not found' });
    }

    res.json(organisation);
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
});

router.post('/', async (req, res) => {
  if (!req.body.name || !req.body.email) {
    res.status(400);
    return res.json({ message: 'One of `name, email` is missing' });
  }

  try {
    //add organisation
      
  } catch (e) {
    return res.status(400).json({ message: e.message, stack: e.stack });
  }
});

router.put('/:id', async (req, res) => {
  try {
      //update organisation
  } catch (e) {
    return res.status(400).json({ message: e.message });
  }
});

export { router as organisationController };