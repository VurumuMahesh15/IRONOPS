
const Incident = require("../models/Incident");

const {
  AppError,
  NotFoundError,
  ConflictError
} = require("../utils/AppError");

// Create an incident
async function createIncident(data) {
  const incident = await Incident.create({
    title: data.title,
    description: data.description ?? null,
    severity: data.severity,
    affectedService: data.affectedService
  });

  return incident;
}

// Get incidents with optional filters
async function getIncidents(query = {}) {
  const filters = {};

  if (query.status) {
    filters.status = query.status;
  }

  if (query.severity) {
    filters.severity = query.severity;
  }

  const sortOrder = query.status === "RESOLVED"
    ? { resolvedAt: -1, _id: -1 }
    : { createdAt: -1, _id: -1 };

  return await Incident.find(filters)
    .sort(sortOrder)
    .lean();
}

// Get one incident
async function getIncidentById(id) {
  const incident = await Incident.findById(id).lean();

  if (!incident) {
    throw new NotFoundError("Incident not found");
  }

  return incident;
}

// Acknowledge an OPEN incident
async function acknowledgeIncident(id, data = {}) {
  const rawAcknowledgedBy = data.acknowledgedBy;

  const acknowledgedBy = typeof rawAcknowledgedBy === "string"
    ? rawAcknowledgedBy.trim() || null
    : null;

  const incident = await Incident.findOneAndUpdate(
    {
      _id: id,
      status: "OPEN"
    },
    {
      $set: {
        status: "ACKNOWLEDGED",
        acknowledgedBy,
        acknowledgedAt: new Date()
      }
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  ).lean();

  if (!incident) {
    const exists = await Incident.exists({ _id: id });

    if (!exists) {
      throw new NotFoundError("Incident not found");
    }

    throw new ConflictError(
      "Only OPEN incidents can be acknowledged"
    );
  }

  return incident;
}

// Resolve an ACKNOWLEDGED incident
async function resolveIncident(id, data = {}) {
  const resolutionSummary =
    typeof data.resolutionSummary === "string"
      ? data.resolutionSummary.trim()
      : "";

  if (!resolutionSummary) {
    throw new AppError("Resolution summary cannot be empty", 400);
  }

  const incident = await Incident.findOneAndUpdate(
    {
      _id: id,
      status: "ACKNOWLEDGED"
    },
    {
      $set: {
        status: "RESOLVED",
        resolutionSummary,
        resolvedAt: new Date()
      }
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  ).lean();

  if (!incident) {
    const exists = await Incident.exists({ _id: id });

    if (!exists) {
      throw new NotFoundError("Incident not found");
    }

    throw new ConflictError(
      "Only ACKNOWLEDGED incidents can be resolved"
    );
  }

  return incident;
}

// Add an investigation note
async function addNote(id, data = {}) {
  const body = typeof data.body === "string"
    ? data.body.trim()
    : "";

  if (!body) {
    throw new AppError("Note cannot be empty", 400);
  }

  const incident = await Incident.findOneAndUpdate(
    {
      _id: id,
      status: { $in: ["OPEN", "ACKNOWLEDGED"] }
    },
    {
      $push: {
        notes: {
          body,
          createdAt: new Date()
        }
      }
    },
    {
      returnDocument: "after",
      runValidators: true
    }
  ).lean();

  if (!incident) {
    const exists = await Incident.exists({ _id: id });

    if (!exists) {
      throw new NotFoundError("Incident not found");
    }

    throw new ConflictError(
      "Notes cannot be added to resolved incidents"
    );
  }

  return incident;
}

module.exports = {
  createIncident,
  getIncidents,
  getIncidentById,
  acknowledgeIncident,
  resolveIncident,
  addNote
};
