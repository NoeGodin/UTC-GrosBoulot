'use strict';

import express from 'express';
import { organisationController } from './controllers/index.js';

export const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req, res) => {
    res.send('Hello World!');
});

app.use('/organisation', organisationController);

app.use((req, res) => {
    res.status(404).json({ message: 'No route found' })
});

export const server = app.listen(port, () => {
  console.log(`App listening on port ${port}`)
});