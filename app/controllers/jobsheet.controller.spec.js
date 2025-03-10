import { expect } from "expect";
import request from "supertest";
import { app, server } from "../server.js";
import { initTestDatabase, resetAndSeedTestDatabase } from "../db/testdb.js";

describe("JobSheet Controller Tests", () => {
  before(async () => {
    try {
      await initTestDatabase();
    } catch (error) {
      console.error("Test setup failed:", error);
      throw error;
    }
  });

  beforeEach(async () => {
    await resetAndSeedTestDatabase();
  });

  it("Should create a new job sheet", async () => {
    const newJobSheet = {
      organisationSiren: 123456789, // Assuming this organisation exists in test DB
      title: "Software Developer",
      positionStatus: "OPEN",
      manager: "John Smith",
      jobType: "FULL_TIME",
      location: "Paris",
      workRhythm: "35h/week",
      salaryRangeMin: 40000,
      salaryRangeMax: 60000,
      description: "We are looking for a talented software developer...",
    };

    await request(app)
      .post("/jobsheet")
      .send(newJobSheet)
      .then((res) => {
        expect(res.status).toBe(201);
        // Check properties using lowercase names as returned by the database
        expect(res.body.organisationsiren).toBe(newJobSheet.organisationSiren);
        expect(res.body.title).toBe(newJobSheet.title);
        expect(res.body.positionstatus).toBe(newJobSheet.positionStatus);
        expect(res.body.salaryrangemin).toEqual(newJobSheet.salaryRangeMin);
        expect(res.body.salaryrangemax).toEqual(newJobSheet.salaryRangeMax);
        expect(res.body).toHaveProperty("id");
      });
  });

  it("Should fail to create a job sheet with missing fields", async () => {
    const incompleteJobSheet = {
      organisationSiren: 123456789,
      title: "Software Developer",
      // Missing other required fields
    };

    await request(app)
      .post("/jobsheet")
      .send(incompleteJobSheet)
      .then((res) => {
        expect(res.status).toBe(400);
        expect(res.body.message).toContain("Missing required field");
      });
  });

  it("Should fail to create a job sheet with non-existent organisation", async () => {
    const jobSheetWithBadOrg = {
      organisationSiren: 999999999, // Assuming this doesn't exist
      title: "Software Developer",
      positionStatus: "OPEN",
      manager: "John Smith",
      jobType: "FULL_TIME",
      location: "Paris",
      workRhythm: "35h/week",
      salaryRangeMin: 40000,
      salaryRangeMax: 60000,
      description: "We are looking for a talented software developer...",
    };

    await request(app)
      .post("/jobsheet")
      .send(jobSheetWithBadOrg)
      .then((res) => {
        expect(res.status).toBe(404);
        expect(res.body.message).toBe("Organisation not found");
      });
  });

  it("Should get all job sheets", async () => {
    await request(app)
      .get("/jobsheet")
      .then((res) => {
        expect(res.status).toBe(200);
        // Assuming there are 10 job sheets in the test database
        expect(res.body.length).toBe(10);
        // Check that the structure is correct using lowercase property names
        expect(res.body[0]).toHaveProperty("id");
        expect(res.body[0]).toHaveProperty("title");
        expect(res.body[0]).toHaveProperty("organisationsiren");
        expect(res.body[0]).toHaveProperty("offers");
      });
  });

  it("Should get a specific job sheet by ID", async () => {
    // Assuming job sheet with ID 1 exists in the test database
    await request(app)
      .get("/jobsheet/1")
      .then((res) => {
        expect(res.status).toBe(200);
        expect(res.body.id).toBe(1);
        expect(res.body).toHaveProperty("title");
        // Use lowercase property name
        expect(res.body).toHaveProperty("positionstatus");
        expect(res.body).toHaveProperty("offers");
      });
  });

  it("Should return 404 for non-existent job sheet", async () => {
    await request(app)
      .get("/jobsheet/9999") // Assuming ID 9999 does not exist
      .then((res) => {
        expect(res.status).toBe(404);
        expect(res.body.message).toBe("Job sheet not found");
      });
  });

  it("Should update an existing job sheet", async () => {
    const updatedData = {
      title: "Senior Software Developer",
      positionStatus: "URGENT",
      salaryRangeMin: 40000,
      salaryRangeMax: 60000,
    };

    // Assuming job sheet with ID 1 exists in the test database
    await request(app)
      .put("/jobsheet/1")
      .send(updatedData)
      .then((res) => {
        expect(res.status).toBe(200);
        expect(res.body.id).toBe(1);
        expect(res.body.title).toBe(updatedData.title);
        // Use lowercase property names for checking the response
        expect(res.body.positionstatus).toBe(updatedData.positionStatus);
        expect(res.body.salaryrangemax).toEqual(updatedData.salaryRangeMax);
        expect(res.body.salaryrangemin).toEqual(updatedData.salaryRangeMin);
      });
  });

  it("Should fail to update with no fields provided", async () => {
    await request(app)
      .put("/jobsheet/1")
      .send({})
      .then((res) => {
        expect(res.status).toBe(400);
        expect(res.body.message).toBe("No fields to update provided");
      });
  });

  it("Should fail to update a non-existent job sheet", async () => {
    const updatedData = {
      title: "Senior Software Developer",
    };

    await request(app)
      .put("/jobsheet/9999") // Assuming ID 9999 does not exist
      .send(updatedData)
      .then((res) => {
        expect(res.status).toBe(404);
        expect(res.body.message).toBe("Job sheet not found");
      });
  });

  it("Should delete a job sheet with no associated offers", async () => {
    // Assuming job sheet with ID 10 exists in the test database and has no offers
    await request(app)
      .delete("/jobsheet/10")
      .then((res) => {
        expect(res.status).toBe(200);
        expect(res.body.message).toBe("Job sheet deleted successfully");
      });

    // Verify it's gone
    await request(app)
      .get("/jobsheet/10")
      .then((res) => {
        expect(res.status).toBe(404);
      });
  });

  it("Should fail to delete a job sheet with associated offers", async () => {
    // Assuming job sheet with ID 1 exists and has associated offers
    await request(app)
      .delete("/jobsheet/1")
      .then((res) => {
        expect(res.status).toBe(400);
        expect(res.body.message).toContain(
          "Cannot delete job sheet with associated offers",
        );
      });
  });

  it("Should fail to delete a non-existent job sheet", async () => {
    await request(app)
      .delete("/jobsheet/9999") // Assuming ID 9999 does not exist
      .then((res) => {
        expect(res.status).toBe(404);
        expect(res.body.message).toBe("Job sheet not found");
      });
  });

  // Clean up after tests
  after(() => {
    server.close();
  });
});
