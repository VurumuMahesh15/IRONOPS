
const express = require("express");
const cors = require("cors");

const incidentRoutes = require("./routes/incidentRoutes");

const notFoundHandler = require("./middleware/notFoundHandler");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Global middleware
app.use(cors());
app.use(express.json());

// API routes
app.use("/api/incidents", incidentRoutes);

// Handle unknown routes
app.use(notFoundHandler);

// Handle application errors
app.use(errorHandler);

module.exports = app;
