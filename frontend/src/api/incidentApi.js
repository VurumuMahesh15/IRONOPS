
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

const normalizeApiError = (error) => {
  const response = error.response;
  const data = response?.data;

  const rawErrors = Array.isArray(data?.errors)
    ? data.errors
    : [];

  const fieldErrors = {};

  rawErrors.forEach((item) => {
    let field = "general";
    let message;

    if (typeof item === "string") {
      message = item;
    } else {
      field = item.path?.join(".") || "general";
      message = item.message || "Invalid value";
    }

    if (!fieldErrors[field]) {
      fieldErrors[field] = [];
    }

    fieldErrors[field].push(message);
  });

  const normalizedError = new Error(
    typeof data?.message === "string"
      ? data.message
      : "Something went wrong. Please try again."
  );

  normalizedError.status = response?.status;
  normalizedError.fieldErrors = fieldErrors;

  return normalizedError;
};

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error))
);

export const getIncidents = async (filters = {}) => {
  const params = {};

  if (filters.status) {
    params.status = filters.status;
  }

  if (filters.severity) {
    params.severity = filters.severity;
  }

  const response = await api.get("/incidents", { params });
  return response.data.data;
};

export const getIncidentById = async (id) => {
  const response = await api.get(`/incidents/${id}`);
  return response.data.data;
};

export const createIncident = async (incidentData) => {
  const response = await api.post("/incidents", incidentData);
  return response.data.data;
};

export const acknowledgeIncident = async (id, acknowledgedBy) => {
  const payload = acknowledgedBy?.trim()
    ? { acknowledgedBy: acknowledgedBy.trim() }
    : {};

  const response = await api.patch(
    `/incidents/${id}/acknowledge`,
    payload
  );

  return response.data.data;
};

export const addIncidentNote = async (id, body) => {
  const response = await api.post(`/incidents/${id}/notes`, { body });
  return response.data.data;
};

export const resolveIncident = async (id, resolutionSummary) => {
  const response = await api.patch(
    `/incidents/${id}/resolve`,
    { resolutionSummary }
  );

  return response.data.data;
};
