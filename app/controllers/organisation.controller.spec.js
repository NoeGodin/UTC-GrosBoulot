// organisationTest.js
import { expect } from 'expect';
import request from 'supertest';
import { app, server } from '../server.js';
import {
  initTestDatabase,
  resetAndSeedTestDatabase,
  closeTestPool
} from '../db/testdb.js';

describe('Organisation Controller Tests', () => {
  before(async () => {
    try {
      await initTestDatabase();
    } catch (error) {
      console.error('Test setup failed:', error);
      throw error;
    }
  });

  beforeEach(async () => {
    await resetAndSeedTestDatabase();
  });

  after(async () => {
    await closeTestPool();
    server.close();
  });

  it('Should create a new organisation', async () => {
    const newOrg = {
      siren: 111222333,
      name: 'NewTestCorp',
      type: 'EURL',
      headOffice: '999 New Street'
    };

    await request(app)
      .post('/organisation')
      .send(newOrg)
      .then(res => {
        expect(res.status).toBe(201);
        expect(res.body.siren).toBe(newOrg.siren);
        expect(res.body.name).toBe(newOrg.name);
      });
  });

  it('Should get all organisations', async () => {
    await request(app)
      .get('/organisation')
      .then(res => {
        expect(res.status).toBe(200);
        expect(res.body.length).toBe(5);
        expect(res.body.some(org => org.siren === 123456789)).toBe(true);
      });
  });

  it('Should update an organisation', async () => {
    const updatedData = {
      name: 'UpdatedTestCorp',
      type: 'SA',
      headOffice: '777 Updated Boulevard'
    };

    await request(app)
      .put('/organisation/123456789')
      .send(updatedData)
      .then(res => {
        expect(res.status).toBe(200);
        expect(res.body.name).toBe(updatedData.name);
      });
  });

  it('Should delete an organisation', async () => {
    await request(app)
      .delete('/organisation/123456789')
      .then(res => {
        expect(res.status).toBe(200);
      });

    await request(app)
      .get('/organisation/123456789')
      .then(res => {
        expect(res.status).toBe(404);
      });
  });
});