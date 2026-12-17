
const incidentService = require("../services/incidentService");

// Create an incident
async function createIncident(req, res, next) {
  try {
    const incident = await incidentService.createIncident(
      req.validated.body
    );

    return res.status(201).json({
      success: true,
      data: incident
    });
  } catch (error) {
    next(error);
  }
}

// List incidents
async function getIncidents(req, res, next) {
  try {
    const incidents = await incidentService.getIncidents(
      req.validated.query
    );

    return res.status(200).json({
      success: true,
      data: incidents
    });
  } catch (error) {
    next(error);
  }
}

// Get one incident
async function getIncidentById(req, res, next) {
  try {
    const incident = await incidentService.getIncidentById(
      req.params.id
    );

    return res.status(200).json({
      success: true,
      data: incident
    });
  } catch (error) {
    next(error);
  }
}

// Acknowledge an incident
async function acknowledgeIncident(req, res, next) {
  try {
    const incident = await incidentService.acknowledgeIncident(
      req.params.id,
      req.validated.body
    );

    return res.status(200).json({
      success: true,
      data: incident
    });
  } catch (error) {
    next(error);
  }
}

// Resolve an incident
async function resolveIncident(req, res, next) {
  try {
    const incident = await incidentService.resolveIncident(
      req.params.id,
      req.validated.body
    );

    return res.status(200).json({
      success: true,
      data: incident
    });
  } catch (error) {
    next(error);
  }
}

// Add an investigation note
async function addNote(req, res, next) {
  try {
    const incident = await incidentService.addNote(
      req.params.id,
      req.validated.body
    );

    return res.status(201).json({
      success: true,
      data: incident
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createIncident,
  getIncidents,
  getIncidentById,
  acknowledgeIncident,
  resolveIncident,
  addNote
};

