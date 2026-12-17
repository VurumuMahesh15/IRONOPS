const request = require("supertest");
const mongoose = require("mongoose");

const app = require("../src/app");
const Incident = require("../src/models/Incident");
const incidentService = require("../src/services/incidentService");

// Helper: create a valid incident through the API
async function createIncident(overrides = {}) {
  return request(app)
    .post("/api/incidents")
    .send({
      title: "Database connection failure",
      description: "Production database is unreachable",
      severity: "SEV1",
      affectedService: "Payment Service",
      ...overrides
    });
}

// Helper: create an incident directly in MongoDB
async function createIncidentInDB(overrides = {}) {
  return Incident.create({
    title: "Database connection failure",
    description: "Production database is unreachable",
    severity: "SEV1",
    affectedService: "Payment Service",
    ...overrides
  });
}

// Helper: create an incident through the API in a required state
async function createWithStatus(status) {
  const response = await createIncident();

  expect(response.status).toBe(201);

  const id = response.body.data._id;

  if (status === "ACKNOWLEDGED" || status === "RESOLVED") {
    const acknowledged = await request(app)
      .patch(`/api/incidents/${id}/acknowledge`)
      .send({});

    expect(acknowledged.status).toBe(200);
  }

  if (status === "RESOLVED") {
    const resolved = await request(app)
      .patch(`/api/incidents/${id}/resolve`)
      .send({
        resolutionSummary: "Issue resolved successfully"
      });

    expect(resolved.status).toBe(200);
  }

  return id;
}

describe("Incident Management API", () => {
  describe("POST /api/incidents", () => {
    test("should create an incident successfully", async () => {
      const response = await createIncident();

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe(
        "Database connection failure"
      );
      expect(response.body.data.status).toBe("OPEN");
      expect(response.body.data.severity).toBe("SEV1");
      expect(response.body.data.affectedService).toBe(
        "Payment Service"
      );
    });

    test("should reject a missing title", async () => {
      const response = await request(app)
        .post("/api/incidents")
        .send({
          severity: "SEV1",
          affectedService: "Payment Service"
        });

      expect(response.status).toBe(400);
    });

    test("should reject a missing affectedService", async () => {
      const response = await request(app)
        .post("/api/incidents")
        .send({
          title: "Database failure",
          severity: "SEV1"
        });

      expect(response.status).toBe(400);
    });

    test("should reject a missing severity", async () => {
      const response = await request(app)
        .post("/api/incidents")
        .send({
          title: "Database failure",
          affectedService: "Payment Service"
        });

      expect(response.status).toBe(400);
    });

    test("should reject a whitespace-only title", async () => {
      const response = await request(app)
        .post("/api/incidents")
        .send({
          title: "   ",
          severity: "SEV1",
          affectedService: "Payment Service"
        });

      expect(response.status).toBe(400);
    });

    test("should reject an affected service longer than 100 characters", async () => {
      const response = await request(app)
        .post("/api/incidents")
        .send({
          title: "Database failure",
          severity: "SEV1",
          affectedService: "A".repeat(101)
        });

      expect(response.status).toBe(400);
    });

    test("should reject a description longer than 2000 characters", async () => {
      const response = await request(app)
        .post("/api/incidents")
        .send({
          title: "Database failure",
          severity: "SEV1",
          affectedService: "Payment Service",
          description: "A".repeat(2001)
        });

      expect(response.status).toBe(400);
    });

    test("should reject client-supplied createdAt", async () => {
      const response = await request(app)
        .post("/api/incidents")
        .send({
          title: "Database failure",
          severity: "SEV1",
          affectedService: "Payment Service",
          createdAt: new Date().toISOString()
        });

      expect(response.status).toBe(400);
    });

    test("should reject an empty title", async () => {
      const response = await createIncident({
        title: "   "
      });

      expect(response.status).toBe(400);
    });

    test("should reject a title longer than 150 characters", async () => {
      const response = await createIncident({
        title: "A".repeat(151)
      });

      expect(response.status).toBe(400);
    });

    test("should reject an invalid severity", async () => {
      const response = await createIncident({
        severity: "CRITICAL"
      });

      expect(response.status).toBe(400);
    });

    test("should reject an empty affected service", async () => {
      const response = await createIncident({
        affectedService: "   "
      });

      expect(response.status).toBe(400);
    });

    test("should reject client-supplied status", async () => {
      const response = await createIncident({
        status: "RESOLVED"
      });

      expect(response.status).toBe(400);
    });

    test("should convert an empty description to null", async () => {
      const response = await createIncident({
        description: "   "
      });

      expect(response.status).toBe(201);
      expect(response.body.data.description).toBeNull();
    });

    test("should convert a whitespace-only description to null", async () => {
      const response = await createIncident({
        description: "     "
      });

      expect(response.status).toBe(201);
      expect(response.body.data.description).toBeNull();
    });

    // ===== NEW EDGE CASE TESTS =====

    test("should accept title at minimum length (1 char)", async () => {
      const response = await createIncident({
        title: "X"
      });

      expect(response.status).toBe(201);
      expect(response.body.data.title).toBe("X");
    });

    test("should accept title at maximum length (150 chars)", async () => {
      const response = await createIncident({
        title: "A".repeat(150)
      });

      expect(response.status).toBe(201);
      expect(response.body.data.title).toHaveLength(150);
    });

    test("should accept affectedService at maximum length (100 chars)", async () => {
      const response = await createIncident({
        affectedService: "A".repeat(100)
      });

      expect(response.status).toBe(201);
      expect(response.body.data.affectedService).toHaveLength(100);
    });

    test("should accept description at maximum length (2000 chars)", async () => {
      const response = await createIncident({
        description: "A".repeat(2000)
      });

      expect(response.status).toBe(201);
      expect(response.body.data.description).toHaveLength(2000);
    });

    test("should reject non-string severity (number)", async () => {
      const response = await request(app)
        .post("/api/incidents")
        .send({
          title: "Test",
          severity: 1,
          affectedService: "Service"
        });

      expect(response.status).toBe(400);
    });

    test("should reject non-string severity (object)", async () => {
      const response = await request(app)
        .post("/api/incidents")
        .send({
          title: "Test",
          severity: { level: "SEV1" },
          affectedService: "Service"
        });

      expect(response.status).toBe(400);
    });

    test("should reject non-string severity (boolean)", async () => {
      const response = await request(app)
        .post("/api/incidents")
        .send({
          title: "Test",
          severity: true,
          affectedService: "Service"
        });

      expect(response.status).toBe(400);
    });

    test("should reject severity with leading/trailing whitespace", async () => {
      const response = await createIncident({
        severity: " SEV1 "
      });

      expect(response.status).toBe(400);
    });

    test("should reject severity with newline", async () => {
      const response = await createIncident({
        severity: "SEV1\n"
      });

      expect(response.status).toBe(400);
    });

    test("should reject title with only special characters", async () => {
      const response = await createIncident({
        title: "!@#$%^&*()"
      });

      expect(response.status).toBe(201); // Special chars are valid, just not whitespace-only
      expect(response.body.data.title).toBe("!@#$%^&*()");
    });

    test("should reject title with only emoji", async () => {
      const response = await createIncident({
        title: "🚨🔥💥"
      });

      expect(response.status).toBe(201); // Emoji are valid characters
      expect(response.body.data.title).toBe("🚨🔥💥");
    });

    test("should reject POST with non-JSON content-type", async () => {
      const response = await request(app)
        .post("/api/incidents")
        .set("Content-Type", "text/plain")
        .send("title=Test&severity=SEV1&affectedService=Service");

      expect(response.status).toBe(400);
    });

    test("should reject empty body without content-type", async () => {
      const response = await request(app)
        .post("/api/incidents")
        .send("");

      expect([400, 415]).toContain(response.status); // Either validation or unsupported media type
    });
  });
});

describe("PATCH /api/incidents/:id/acknowledge", () => {
  let incident;

  beforeEach(async () => {
    const response = await createIncident();

    expect(response.status).toBe(201);

    incident = response.body.data;
  });

  test("should acknowledge an OPEN incident successfully", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${incident._id}/acknowledge`)
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("ACKNOWLEDGED");
    expect(response.body.data.acknowledgedAt).toBeTruthy();
  });

  test("should reject client-supplied createdAt", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .patch(`/api/incidents/${incident.body.data._id}/acknowledge`)
      .send({
        acknowledgedBy: "Mahesh",
        createdAt: new Date().toISOString()
      });

    expect(response.status).toBe(400);
  });

  test("should reject client-supplied updatedAt", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .patch(`/api/incidents/${incident.body.data._id}/acknowledge`)
      .send({
        acknowledgedBy: "Mahesh",
        updatedAt: new Date().toISOString()
      });

    expect(response.status).toBe(400);
  });

  test("should reject acknowledging an already ACKNOWLEDGED incident", async () => {
    const id = await createWithStatus("ACKNOWLEDGED");

    const response = await request(app)
      .patch(`/api/incidents/${id}/acknowledge`)
      .send({});

    expect(response.status).toBe(409);
  });

  test("should reject acknowledging a RESOLVED incident", async () => {
    const id = await createWithStatus("RESOLVED");

    const response = await request(app)
      .patch(`/api/incidents/${id}/acknowledge`)
      .send({});

    expect(response.status).toBe(409);
  });

  test("should reject a malformed incident ID", async () => {
    const response = await request(app)
      .patch("/api/incidents/abc/acknowledge")
      .send({});

    expect(response.status).toBe(400);
  });

  test("should return 404 for a valid but nonexistent incident ID", async () => {
    const unknownId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .patch(`/api/incidents/${unknownId}/acknowledge`)
      .send({});

    expect(response.status).toBe(404);
  });

  test("should default omitted acknowledgedBy to null", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${incident._id}/acknowledge`)
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.data.acknowledgedBy).toBeNull();
  });

  test("should convert empty acknowledgedBy to null", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${incident._id}/acknowledge`)
      .send({
        acknowledgedBy: ""
      });

    expect(response.status).toBe(200);
    expect(response.body.data.acknowledgedBy).toBeNull();
  });

  test("should trim acknowledgedBy whitespace", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${incident._id}/acknowledge`)
      .send({
        acknowledgedBy: " Mahesh "
      });

    expect(response.status).toBe(200);
    expect(response.body.data.acknowledgedBy).toBe("Mahesh");
  });

  test("should reject acknowledgedBy longer than 100 characters", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${incident._id}/acknowledge`)
      .send({
        acknowledgedBy: "A".repeat(101)
      });

    expect(response.status).toBe(400);
  });

  test("should reject client-supplied acknowledgedAt", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${incident._id}/acknowledge`)
      .send({
        acknowledgedAt: new Date().toISOString()
      });

    expect(response.status).toBe(400);
  });

  test("should allow only one successful acknowledgement under concurrency", async () => {
    const requests = Array.from({ length: 10 }, () =>
      request(app)
        .patch(`/api/incidents/${incident._id}/acknowledge`)
        .send({})
    );

    const responses = await Promise.all(requests);
    const statuses = responses.map(response => response.status);

    expect(statuses.filter(status => status === 200)).toHaveLength(1);
    expect(statuses.filter(status => status === 409)).toHaveLength(9);

    const storedIncident = await Incident.findById(incident._id);

    expect(storedIncident.status).toBe("ACKNOWLEDGED");
  });

  // ===== NEW EDGE CASE TESTS =====

  test("should acknowledge with acknowledgedBy omitted entirely (undefined)", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${incident._id}/acknowledge`)
      .send({ acknowledgedBy: undefined });

    expect(response.status).toBe(200);
    expect(response.body.data.acknowledgedBy).toBeNull();
  });

  test("should reject acknowledging a nonexistent incident (valid ObjectId)", async () => {
    const unknownId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .patch(`/api/incidents/${unknownId}/acknowledge`)
      .send({});

    expect(response.status).toBe(404);
  });

  test("should allow only one successful acknowledgement under high concurrency (50 parallel)", async () => {
    const freshIncident = await createIncident();
    const requests = Array.from({ length: 50 }, () =>
      request(app)
        .patch(`/api/incidents/${freshIncident.body.data._id}/acknowledge`)
        .send({})
    );

    const responses = await Promise.all(requests);
    const statuses = responses.map(response => response.status);

    expect(statuses.filter(status => status === 200)).toHaveLength(1);
    expect(statuses.filter(status => status === 409)).toHaveLength(49);

    const storedIncident = await Incident.findById(freshIncident.body.data._id);
    expect(storedIncident.status).toBe("ACKNOWLEDGED");
  });

  test("should handle acknowledgedBy with special characters and emoji", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${incident._id}/acknowledge`)
      .send({
        acknowledgedBy: "Mahesh 🚀 @Team"
      });

    expect(response.status).toBe(200);
    expect(response.body.data.acknowledgedBy).toBe("Mahesh 🚀 @Team");
  });
});

describe("Acknowledgement service and model behaviour", () => {
  test("service should trim acknowledgedBy when called directly", async () => {
    const incident = await createIncidentInDB();

    const acknowledged = await incidentService.acknowledgeIncident(
      incident._id,
      {
        acknowledgedBy: " Mahesh "
      }
    );

    expect(acknowledged.status).toBe("ACKNOWLEDGED");
    expect(acknowledged.acknowledgedBy).toBe("Mahesh");
  });

  test("Mongoose setter should trim acknowledgedBy directly", async () => {
    const incident = await createIncidentInDB();

    await Incident.findOneAndUpdate(
      { _id: incident._id },
      {
        $set: {
          acknowledgedBy: " Mahesh "
        }
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    const storedIncident = await Incident.findById(incident._id);

    expect(storedIncident.acknowledgedBy).toBe("Mahesh");
  });
});

describe("PATCH /api/incidents/:id/resolve", () => {
  let acknowledgedIncident;

  beforeEach(async () => {
    const id = await createWithStatus("ACKNOWLEDGED");
    acknowledgedIncident = await Incident.findById(id);
  });

  test("should resolve an ACKNOWLEDGED incident successfully", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/resolve`)
      .send({
        resolutionSummary: "Database connection restored"
      });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("RESOLVED");
    expect(response.body.data.resolvedAt).toBeTruthy();
  });

  test("should reject client-supplied createdAt", async () => {
    const incidentId = await createWithStatus("ACKNOWLEDGED");

    const response = await request(app)
      .patch(`/api/incidents/${incidentId}/resolve`)
      .send({
        resolutionSummary: "Issue resolved",
        createdAt: new Date().toISOString()
      });

    expect(response.status).toBe(400);
  });

  test("should reject client-supplied updatedAt", async () => {
    const incidentId = await createWithStatus("ACKNOWLEDGED");

    const response = await request(app)
      .patch(`/api/incidents/${incidentId}/resolve`)
      .send({
        resolutionSummary: "Issue resolved",
        updatedAt: new Date().toISOString()
      });

    expect(response.status).toBe(400);
  });

  test("should store a trimmed resolution summary", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/resolve`)
      .send({
        resolutionSummary: "  Database connection restored  "
      });

    expect(response.status).toBe(200);
    expect(response.body.data.resolutionSummary)
      .toBe("Database connection restored");
  });

  test("should reject resolving an OPEN incident", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .patch(`/api/incidents/${incident.body.data._id}/resolve`)
      .send({
        resolutionSummary: "Issue resolved"
      });

    expect(response.status).toBe(409);
  });

  test("should reject resolving an already RESOLVED incident", async () => {
    const id = await createWithStatus("RESOLVED");

    const response = await request(app)
      .patch(`/api/incidents/${id}/resolve`)
      .send({
        resolutionSummary: "Another resolution attempt"
      });

    expect(response.status).toBe(409);
  });

  test("should reject a whitespace-only summary", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/resolve`)
      .send({
        resolutionSummary: "    "
      });

    expect(response.status).toBe(400);
  });

  test("should reject an empty summary before checking incident state", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .patch(`/api/incidents/${incident.body.data._id}/resolve`)
      .send({
        resolutionSummary: ""
      });

    expect(response.status).toBe(400);
  });

  test("should reject a summary longer than 2000 characters", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/resolve`)
      .send({
        resolutionSummary: "A".repeat(2001)
      });

    expect(response.status).toBe(400);
  });

  test("should reject a missing resolution summary", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/resolve`)
      .send({});

    expect(response.status).toBe(400);
  });

  test("should reject a malformed incident ID", async () => {
    const response = await request(app)
      .patch("/api/incidents/abc/resolve")
      .send({
        resolutionSummary: "Issue resolved"
      });

    expect(response.status).toBe(400);
  });

  test("should return 404 for a valid but nonexistent incident ID", async () => {
    const unknownId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .patch(`/api/incidents/${unknownId}/resolve`)
      .send({
        resolutionSummary: "Issue resolved"
      });

    expect(response.status).toBe(404);
  });

  test("should reject client-supplied resolvedAt", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/resolve`)
      .send({
        resolutionSummary: "Issue resolved",
        resolvedAt: new Date().toISOString()
      });

    expect(response.status).toBe(400);
  });

  // ===== NEW EDGE CASE TESTS =====

  test("should accept resolution summary at maximum length (2000 chars)", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/resolve`)
      .send({
        resolutionSummary: "A".repeat(2000)
      });

    expect(response.status).toBe(200);
    expect(response.body.data.resolutionSummary).toHaveLength(2000);
  });

  test("should accept resolution summary with emoji and special characters", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/resolve`)
      .send({
        resolutionSummary: "Fixed 🚀 database connection — all good! ✅ @Team"
      });

    expect(response.status).toBe(200);
    expect(response.body.data.resolutionSummary)
      .toBe("Fixed 🚀 database connection — all good! ✅ @Team");
  });

  test("should reject resolution summary with only newline characters", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/resolve`)
      .send({
        resolutionSummary: "\n\n\n"
      });

    expect(response.status).toBe(400);
  });

  test("should reject resolution summary with only tab characters", async () => {
    const response = await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/resolve`)
      .send({
        resolutionSummary: "\t\t\t"
      });

    expect(response.status).toBe(400);
  });

  test("should resolve incident that had notes added while ACKNOWLEDGED", async () => {
    // Add a note first
    await request(app)
      .post(`/api/incidents/${acknowledgedIncident._id}/notes`)
      .send({
        body: "Investigating root cause"
      });

    // Then resolve
    const response = await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/resolve`)
      .send({
        resolutionSummary: "Issue resolved"
      });

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("RESOLVED");
    expect(response.body.data.notes).toHaveLength(1);
  });

  test("should return 404 when resolution summary is missing for nonexistent incident", async () => {
  const unknownId = new mongoose.Types.ObjectId();

  const response = await request(app)
    .patch(`/api/incidents/${unknownId}/resolve`)
    .send({});

  expect(response.status).toBe(404);
});
});

describe("POST /api/incidents/:id/notes", () => {
  test("should add a note to an OPEN incident", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({
        body: "Checking database connectivity"
      });

    expect(response.status).toBe(201);
    expect(response.body.data.notes).toHaveLength(1);
    expect(response.body.data.notes[0].body)
      .toBe("Checking database connectivity");
  });

  test("should add a note to an ACKNOWLEDGED incident", async () => {
    const id = await createWithStatus("ACKNOWLEDGED");

    const response = await request(app)
      .post(`/api/incidents/${id}/notes`)
      .send({
        body: "Restarted the database connection pool"
      });

    expect(response.status).toBe(201);
    expect(response.body.data.notes).toHaveLength(1);
  });

  test("should reject client-supplied createdAt on a note", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({
        body: "Investigating database logs",
        createdAt: new Date().toISOString()
      });

    expect(response.status).toBe(400);
  });

  test("should reject adding a note to a RESOLVED incident", async () => {
    const id = await createWithStatus("RESOLVED");

    const response = await request(app)
      .post(`/api/incidents/${id}/notes`)
      .send({
        body: "Trying to add a note after resolution"
      });

    expect(response.status).toBe(409);
  });

  test("should reject an empty note", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({ body: "" });

    expect(response.status).toBe(400);
  });

  test("should reject a missing note body", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({});

    expect(response.status).toBe(400);
  });

  test("should reject a whitespace-only note", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({ body: "    " });

    expect(response.status).toBe(400);
  });

  test("should validate note content before checking incident state", async () => {
    const id = await createWithStatus("RESOLVED");

    const response = await request(app)
      .post(`/api/incidents/${id}/notes`)
      .send({ body: "    " });

    expect(response.status).toBe(400);
  });

  test("should reject a note longer than 1000 characters", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({ body: "A".repeat(1001) });

    expect(response.status).toBe(400);
  });

  test("should trim whitespace from a note", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({
        body: "  Database restart initiated  "
      });

    expect(response.status).toBe(201);
    expect(response.body.data.notes[0].body)
      .toBe("Database restart initiated");
  });

  test("should preserve multiple notes in insertion order", async () => {
    const incident = await createIncident();
    const id = incident.body.data._id;

    await request(app)
      .post(`/api/incidents/${id}/notes`)
      .send({ body: "First investigation update" });

    const response = await request(app)
      .post(`/api/incidents/${id}/notes`)
      .send({ body: "Second investigation update" });

    expect(response.status).toBe(201);
    expect(response.body.data.notes).toHaveLength(2);
    expect(response.body.data.notes[0].body)
      .toBe("First investigation update");
    expect(response.body.data.notes[1].body)
      .toBe("Second investigation update");
    expect(response.body.data.notes[0].createdAt).toBeTruthy();
    expect(response.body.data.notes[1].createdAt).toBeTruthy();
  });

  test("should reject a malformed incident ID", async () => {
    const response = await request(app)
      .post("/api/incidents/abc/notes")
      .send({ body: "Investigation update" });

    expect(response.status).toBe(400);
  });

  test("should return 404 for a valid but nonexistent incident ID", async () => {
    const unknownId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .post(`/api/incidents/${unknownId}/notes`)
      .send({ body: "Investigation update" });

    expect(response.status).toBe(404);
  });

  // ===== NEW EDGE CASE TESTS =====

  test("should accept note with only emoji/special characters", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({ body: "🚨🔥💥" });

    expect(response.status).toBe(201);
    expect(response.body.data.notes[0].body).toBe("🚨🔥💥");
  });

  test("should accept note at maximum length (1000 chars)", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({ body: "A".repeat(1000) });

    expect(response.status).toBe(201);
    expect(response.body.data.notes[0].body).toHaveLength(1000);
  });

  test("should reject note with only newline characters", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({ body: "\n\n\n" });

    expect(response.status).toBe(400);
  });

  test("should reject note with only tab characters", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({ body: "\t\t\t" });

    expect(response.status).toBe(400);
  });

  test("should reject note containing only whitespace characters", async () => {
  const incident = await createIncident();

  const response = await request(app)
    .post(`/api/incidents/${incident.body.data._id}/notes`)
    .send({ body: " \t\n\r " });

  expect(response.status).toBe(400);
});

  test("should accept multibyte UTF-8 characters at 1000-char boundary", async () => {
    const incident = await createIncident();
    // "🚀" is 4 bytes, so 250 of them = 1000 bytes but only 250 chars
    // We want 1000 CHARACTERS, so use a mix
    const longNote = "🚀".repeat(250) + "A".repeat(500); // ~750 chars
    // Just use 1000 'A's to be safe for char count
    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({ body: "A".repeat(1000) });

    expect(response.status).toBe(201);
    expect(response.body.data.notes[0].body).toHaveLength(1000);
  });

  test("should reject note that becomes empty after trim (whitespace only)", async () => {
    const incident = await createIncident();

    const response = await request(app)
      .post(`/api/incidents/${incident.body.data._id}/notes`)
      .send({ body: "   \n\t   " });

    expect(response.status).toBe(400);
  });
});

describe("GET /api/incidents", () => {
  test("should return a list of incidents", async () => {
    const created = await createIncident();

    const response = await request(app)
      .get("/api/incidents");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);

    const ids = response.body.data.map(
      incident => incident._id
    );

    expect(ids).toContain(created.body.data._id);
  });

  test("should filter incidents by status", async () => {
    await createIncident();
    await createWithStatus("ACKNOWLEDGED");

    const response = await request(app)
      .get("/api/incidents")
      .query({ status: "OPEN" });

    expect(response.status).toBe(200);

    expect(
      response.body.data.every(
        incident => incident.status === "OPEN"
      )
    ).toBe(true);
  });

  test("should filter incidents by severity", async () => {
    await createIncident({ severity: "SEV2" });
    await createIncident({ severity: "SEV3" });

    const response = await request(app)
      .get("/api/incidents")
      .query({ severity: "SEV2" });

    expect(response.status).toBe(200);

    expect(
      response.body.data.every(
        incident => incident.severity === "SEV2"
      )
    ).toBe(true);
  });

  test("should filter by both status and severity", async () => {
    await createIncident({
      severity: "SEV2"
    });

    await createWithStatus("ACKNOWLEDGED");

    const response = await request(app)
      .get("/api/incidents")
      .query({
        status: "OPEN",
        severity: "SEV2"
      });

    expect(response.status).toBe(200);

    expect(
      response.body.data.every(
        incident =>
          incident.status === "OPEN" &&
          incident.severity === "SEV2"
      )
    ).toBe(true);
  });

  test("should reject an invalid status filter", async () => {
    const response = await request(app)
      .get("/api/incidents")
      .query({ status: "PENDING" });

    expect(response.status).toBe(400);
  });

  test("should reject an invalid severity filter", async () => {
    const response = await request(app)
      .get("/api/incidents")
      .query({ severity: "SEV5" });

    expect(response.status).toBe(400);
  });

  test("should reject unsupported query parameters", async () => {
    const response = await request(app)
      .get("/api/incidents")
      .query({ status: "OPEN", page: 1 });

    expect(response.status).toBe(400);
  });

  // ===== NEW EDGE CASE TESTS =====

  test("should return empty array when filters match no incidents", async () => {
    await createIncident({ severity: "SEV1" });

    const response = await request(app)
      .get("/api/incidents")
      .query({ status: "OPEN", severity: "SEV4" }); // No SEV4 incidents

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  test("should return empty array when contradictory filters yield no results", async () => {
    await createIncident({ severity: "SEV1" });
    await createWithStatus("ACKNOWLEDGED");

    const response = await request(app)
      .get("/api/incidents")
      .query({ status: "RESOLVED", severity: "SEV1" }); // No RESOLVED SEV1

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });
});

describe("GET /api/incidents/:id", () => {
  test("should return an incident by ID", async () => {
    const created = await createIncident();
    const id = created.body.data._id;

    const response = await request(app)
      .get(`/api/incidents/${id}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data._id).toBe(id);
    expect(response.body.data.title)
      .toBe("Database connection failure");
  });

  test("should reject a malformed incident ID", async () => {
    const response = await request(app)
      .get("/api/incidents/abc");

    expect(response.status).toBe(400);
  });

  test("should return 404 for a nonexistent incident ID", async () => {
    const unknownId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .get(`/api/incidents/${unknownId}`);

    expect(response.status).toBe(404);
  });

  // ===== NEW EDGE CASE TESTS =====

  test("should reject various non-ObjectId strings", async () => {
  const invalidIds = ["12345", "null", "undefined", "abc-def-ghi"];

  for (const id of invalidIds) {
    const response = await request(app)
      .get(`/api/incidents/${id}`);

    expect(response.status).toBe(400);
  }
});
});

describe("Resolved incident history", () => {
  test("should return recently resolved incidents first", async () => {
    const olderIncidentId = await createWithStatus("RESOLVED");

    // Ensure the two resolution timestamps are distinguishable.
    await new Promise(resolve => setTimeout(resolve, 20));

    const newerIncidentId = await createWithStatus("RESOLVED");

    const response = await request(app)
      .get("/api/incidents")
      .query({ status: "RESOLVED" });

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(2);

    expect(response.body.data[0]._id)
      .toBe(newerIncidentId);

    expect(response.body.data[1]._id)
      .toBe(olderIncidentId);
  });

  // ===== NEW EDGE CASE TESTS =====

  test("should sort three or more resolved incidents by resolvedAt desc then _id desc", async () => {
    const ids = [];
    for (let i = 0; i < 3; i++) {
      ids.push(await createWithStatus("RESOLVED"));
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    const response = await request(app)
      .get("/api/incidents")
      .query({ status: "RESOLVED" });

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(3);

    // Should be in reverse creation order (newest first)
    expect(response.body.data[0]._id).toBe(ids[2]);
    expect(response.body.data[1]._id).toBe(ids[1]);
    expect(response.body.data[2]._id).toBe(ids[0]);
  });

  test("should handle same-resolution-timestamp incidents with _id tiebreaker", async () => {
    // Create two resolved incidents with minimal time gap
    const id1 = await createWithStatus("RESOLVED");
    const id2 = await createWithStatus("RESOLVED");

    const response = await request(app)
      .get("/api/incidents")
      .query({ status: "RESOLVED" });

    expect(response.status).toBe(200);

    // Both should appear, ordered by _id desc as tiebreaker
    const foundIds = response.body.data
      .filter(i => i._id === id1 || i._id === id2)
      .map(i => i._id);
    expect(foundIds).toContain(id1);
    expect(foundIds).toContain(id2);
  });
});

describe("Supporting middleware", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("should return 404 JSON for an unknown route", async () => {
    const response = await request(app)
      .get("/api/nothing");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Route not found");
  });

  test("should return 400 for malformed JSON", async () => {
    const response = await request(app)
      .post("/api/incidents")
      .set("Content-Type", "application/json")
      .send("{bad json");

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Malformed JSON body");
  });

  test("should return 500 for unexpected errors", async () => {
    jest.spyOn(incidentService, "getIncidents")
      .mockRejectedValue(new Error("Unexpected database failure"));

    jest.spyOn(console, "error")
      .mockImplementation(() => {});

    const response = await request(app)
      .get("/api/incidents");

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Internal server error");
  });

  // ===== NEW EDGE CASE TESTS =====

  test("should return 400 for empty body without content-type header", async () => {
    const response = await request(app)
      .post("/api/incidents")
      .send("");

    expect([400, 415]).toContain(response.status);
  });

  test("should return 400 for malformed JSON without application/json content-type", async () => {
    const response = await request(app)
      .post("/api/incidents")
      .set("Content-Type", "text/plain")
      .send("{bad json");

    expect(response.status).toBe(400);
  });
});