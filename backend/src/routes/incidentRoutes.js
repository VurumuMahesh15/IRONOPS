
const express = require("express");
const router = express.Router();

const incidentController = require("../controllers/incidentController");

const validateRequest = require("../middleware/validateRequest");
const validateIncident = require("../middleware/validateIncident");

const {
  createIncidentSchema,
  acknowledgeIncidentSchema,
  resolveIncidentSchema,
  addNoteSchema,
  incidentQuerySchema
} = require("../validators/incidentValidator");

// Create an incident
router.post(
  "/",
  validateRequest(createIncidentSchema),
  incidentController.createIncident
);

// List incidents with optional filters
router.get(
  "/",
  validateRequest(incidentQuerySchema, "query"),
  incidentController.getIncidents
);

// Get one incident
router.get(
  "/:id",
  validateIncident,
  incidentController.getIncidentById
);

// Acknowledge an incident
router.patch(
  "/:id/acknowledge",
  validateIncident,
  validateRequest(acknowledgeIncidentSchema),
  incidentController.acknowledgeIncident
);

// Add an investigation note
router.post(
  "/:id/notes",
  validateIncident,
  validateRequest(addNoteSchema),
  incidentController.addNote
);

// Resolve an incident
router.patch(
  "/:id/resolve",
  validateIncident,
  validateRequest(resolveIncidentSchema),
  incidentController.resolveIncident
);

module.exports = router;
