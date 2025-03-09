'use strict';

import express from 'express';
import swaggerUi from 'swagger-ui-express';
import swaggerJSDoc from 'swagger-jsdoc';
import cors from 'cors';
import { organisationController, userController, offerController,jobSheetController } from './controllers/index.js';
import authMiddleware from './middlewares/auth.middleware.js';
import { PostgreSQL } from './db/db.js';


const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API Documentation',
      version: '1.0.0',
      description: 'Documentation de l\'API',
    },
    servers: [
      {
       url: `http://localhost:${process.env.PORT || 3000}`,
      },
    ],
  },
  apis: ['./app/controllers/*.js','./app/server.js']
};

const swaggerUiOptions = {
  explorer: true
};


export const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(PostgreSQL);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const swaggerSpec = swaggerJSDoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions));

app.use('/organisation', organisationController);
app.use('/offer', offerController);
app.use('/user', userController);
app.use('/jobsheet', jobSheetController);

// Protected route
//TODO : delete
app.use('/api', authMiddleware, (req, res) => {
    res.json({ message: 'Welcome to the protected API!' });
});

app.use((req, res) => {
    res.status(404).json({ message: 'No route found' })
});

export const server = app.listen(port, () => {
  console.log(`App listening on port ${port}`)
});