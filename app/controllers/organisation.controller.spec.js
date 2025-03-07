import request from 'supertest';
import { expect } from 'expect';
import { app, server } from '../server.js';

describe('Organisation Controller', () => {

  after(() => {
    server.close();
  });

  it('CRUD Operations', async () => {
    let siren = 123123123;

    // POST REQUEST TEST
    await request(app)
      .post('/organisation')
      .send({
        siren,
        name: 'TestCorp',
        type: 'SAS',
        headOffice: '123 Main Street'
      })
      .then(res => {
        expect(res.status).toBe(201);
        expect(res.body.siren).toBe(siren);
        expect(res.body.name).toBe('TestCorp');
        expect(res.body.type).toBe('SAS');
        expect(res.body.headOffice).toBe('123 Main Street');
      });

    // GET REQUEST TEST
    await request(app)
      .get('/organisation')
      .then(res => {
        expect(res.status).toBe(200);
        expect(res.body.length).toBeGreaterThan(0);
        expect(res.body.some(org => org.siren === siren)).toBe(true);
      });

    // GET BY ID REQUEST TEST
    await request(app)
      .get(`/organisation/${siren}`)
      .then(res => {
        expect(res.status).toBe(200);
        expect(res.body.siren).toBe(siren);
        expect(res.body.name).toBe('TestCorp');
      });

  });

  it('Handles duplicate organisation creation', async () => {
    await request(app)
      .post('/organisation')
      .send({
        siren: 123456789,
        name: 'DuplicateCorp',
        type: 'SARL',
        headOffice: '456 Another Street'
      })
      .then(res => {
        expect(res.status).toBe(409);
        expect(res.body.message).toBe('Organisation already exists');
      });
  });

  it('Handles missing fields', async () => {
    await request(app)
      .post('/organisation')
      .send({ name: 'IncompleteCorp' })
      .then(res => {
        expect(res.status).toBe(400);
        expect(res.body.message).toBe('Missing required fields: siren, name, type, headOffice');
      });
  });

  it('Handles non-existent organisation', async () => {
    await request(app)
      .get('/organisation/999999999')
      .then(res => {
        expect(res.status).toBe(404);
        expect(res.body.message).toBe('Organisation not found');
      });
  });
});