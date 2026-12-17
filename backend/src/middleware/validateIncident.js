
const Incident = require("../models/Incident");
const { NotFoundError } = require("../utils/AppError");

async function validateIncident(req, res, next) {
  try {
    const { id } = req.params;

    // Check ObjectId format first
    if (!/^[a-f0-9]{24}$/i.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident ID"
      });
    }

    // Check whether incident exists
    const exists = await Incident.exists({ _id: id });

    if (!exists) {
      throw new NotFoundError("Incident not found");
    }

    next();
  } catch (error) {
    next(error);
  }
}

module.exports = validateIncident;
