import { expect } from "expect";
import request from "supertest";
import { app, server } from "../server.js";
import { initTestDatabase, resetAndSeedTestDatabase } from "../db/testdb.js";

describe("Offer Controller Tests", () => {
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

  it("Should create a new offer", async () => {
    const newOffer = {
      jobSheetId: 1, // Assuming job sheet with ID 1 exists in test DB
      state: "non publiée",
      validityDate: "2025-12-31",
      indication: "Urgent delivery",
      numberOfRequestedPieces: 5,
    };

    await request(app)
      .post("/offer")
      .send(newOffer)
      .then((res) => {
        expect(res.status).toBe(201);
        expect(res.body.jobSheet.id).toBe(newOffer.jobSheetId);
        expect(res.body.state).toBe(newOffer.state);
        expect(res.body.indication).toBe(newOffer.indication);
        expect(res.body.numberOfRequestedPieces).toBe(
          newOffer.numberOfRequestedPieces,
        );
      });
  });

  it("Should fail to create an offer with missing fields", async () => {
    const incompleteOffer = {
      jobSheetId: 1,
      state: "non publiée",
    };

    await request(app)
      .post("/offer")
      .send(incompleteOffer)
      .then((res) => {
        expect(res.status).toBe(400);
        expect(res.body.message).toContain("Missing required field");
      });
  });

  it("Should get all offers", async () => {
    await request(app)
      .get("/offer")
      .then((res) => {
        expect(res.status).toBe(200);
        // Assuming there are 3 offers in the test database
        expect(res.body.length).toBe(8);
        // Check that the structure is correct
        expect(res.body[0]).toHaveProperty("id");
        expect(res.body[0]).toHaveProperty("jobSheet");
        expect(res.body[0]).toHaveProperty("state");
      });
  });

  it("Should get a specific offer by ID", async () => {
    // Assuming offer with ID 1 exists in the test database
    await request(app)
      .get("/offer/1")
      .then((res) => {
        expect(res.status).toBe(200);
        expect(res.body.id).toBe(1);
        expect(res.body).toHaveProperty("jobSheet");
        expect(res.body).toHaveProperty("state");
        expect(res.body).toHaveProperty("validityDate");
      });
  });

  it("Should return 404 for non-existent offer", async () => {
    await request(app)
      .get("/offer/9999") // Assuming ID 9999 does not exist
      .then((res) => {
        expect(res.status).toBe(404);
        expect(res.body.message).toBe("Offer not found");
      });
  });

  it("Should update an existing offer", async () => {
    const updatedData = {
      state: "non publiée",
      indication: "Updated indication",
      numberOfRequestedPieces: 10,
    };

    // Assuming offer with ID 1 exists in the test database
    await request(app)
      .put("/offer/1")
      .send(updatedData)
      .then((res) => {
        expect(res.status).toBe(200);
        expect(res.body.id).toBe(1);
        expect(res.body.state).toBe(updatedData.state);
        expect(res.body.indication).toBe(updatedData.indication);
        expect(res.body.numberOfRequestedPieces).toBe(
          updatedData.numberOfRequestedPieces,
        );
      });
  });

  it("Should fail to update with no fields provided", async () => {
    await request(app)
      .put("/offer/1")
      .send({})
      .then((res) => {
        expect(res.status).toBe(400);
        expect(res.body.message).toBe("No fields to update provided");
      });
  });

  it("Should fail to update a non-existent offer", async () => {
    const updatedData = {
      state: "non publiée",
    };

    await request(app)
      .put("/offer/9999") // Assuming ID 9999 does not exist
      .send(updatedData)
      .then((res) => {
        expect(res.status).toBe(404);
        expect(res.body.message).toBe("Offer not found");
      });
  });

  it("Should delete an offer", async () => {
    // Assuming offer with ID 2 exists in the test database
    await request(app)
      .delete("/offer/2")
      .then((res) => {
        expect(res.status).toBe(200);
        expect(res.body.message).toBe("Offer deleted successfully");
      });

    // Verify it's gone
    await request(app)
      .get("/offer/2")
      .then((res) => {
        expect(res.status).toBe(404);
      });
  });

  it("Should fail to delete a non-existent offer", async () => {
    await request(app)
      .delete("/offer/9999") // Assuming ID 9999 does not exist
      .then((res) => {
        expect(res.status).toBe(404);
        expect(res.body.message).toBe("Offer not found");
      });
  });
});
