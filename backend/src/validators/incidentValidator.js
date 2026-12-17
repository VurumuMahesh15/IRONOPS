
const { z } = require("zod");

const severitySchema = z.enum([
  "SEV1",
  "SEV2",
  "SEV3",
  "SEV4"
]);

const statusSchema = z.enum([
  "OPEN",
  "ACKNOWLEDGED",
  "RESOLVED"
]);

const createIncidentSchema = z.object({
  title: z.string().trim().min(1).max(150),

  description: z.string()
    .max(2000)
    .optional()
    .transform((value) => value?.trim() || null),

  severity: severitySchema,

  affectedService: z.string().trim().min(1).max(100)
}).strict();

const acknowledgeIncidentSchema = z.object({
  acknowledgedBy: z.string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => value || null)
}).strict();

const resolveIncidentSchema = z.object({
  resolutionSummary: z.string().trim().min(1).max(2000)
}).strict();

const addNoteSchema = z.object({
  body: z.string().trim().min(1).max(1000)
}).strict();

const incidentQuerySchema = z.object({
  status: statusSchema.optional(),
  severity: severitySchema.optional()
}).strict();

module.exports = {
  createIncidentSchema,
  acknowledgeIncidentSchema,
  resolveIncidentSchema,
  addNoteSchema,
  incidentQuerySchema
};
