
const mongoose = require("mongoose");

// Schema for investigation notes
const noteSchema = new mongoose.Schema({
  body: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 1000
  },
  createdAt: {
    type: Date,
    default: Date.now,
    immutable: true
  }
});

// Main Incident schema
const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 150
    },

    description: {
      type: String,
      default: null,
      maxlength: 2000,
      set: (value) => {
        if (value == null || value.trim() === "") {
          return null;
        }
        return value.trim();
      }
    },

    severity: {
      type: String,
      required: true,
      enum: ["SEV1", "SEV2", "SEV3", "SEV4"]
    },

    affectedService: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100
    },

    status: {
      type: String,
      required: true,
      enum: ["OPEN", "ACKNOWLEDGED", "RESOLVED"],
      default: "OPEN"
    },

    acknowledgedBy: {
      type: String,
      default: null,
      maxlength: 100,
      set: (value) => {
        if (value == null || value.trim() === "") {
          return null;
        }
        return value.trim();
      }
    },

    resolutionSummary: {
      type: String,
      default: null,
      trim: true,
      minlength: 1,
      maxlength: 2000
    },

    notes: {
      type: [noteSchema],
      default: []
    },

    acknowledgedAt: {
      type: Date,
      default: null
    },

    resolvedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

// Indexes for common incident queries
incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ status: 1, resolvedAt: -1 });

module.exports = mongoose.model("Incident", incidentSchema);
