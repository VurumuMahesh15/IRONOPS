
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createIncident } from "../api/incidentApi";

function CreateIncidentPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    severity: "SEV3",
    affectedService: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = {
        title: form.title.trim(),
        severity: form.severity,
        affectedService: form.affectedService.trim(),
      };

      if (form.description.trim()) {
        payload.description = form.description.trim();
      }

      await createIncident(payload);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Link to="/" className="back-link">
        ← Back to Dashboard
      </Link>

      <header className="page-header">
        <div>
          <h1>Create Incident</h1>
          <p className="page-subtitle">
            Report and track a new service disruption.
          </p>
        </div>
      </header>

      <section className="form-panel">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="title">Incident Title</label>
            <input
              className="form-control"
              id="title"
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              maxLength={120}
              placeholder="e.g. Payment API returning errors"
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              className="form-control"
              id="description"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe the incident and its impact..."
            />
          </div>

          <div className="form-group">
            <label htmlFor="severity">Severity Level</label>
            <select
              className="form-control"
              id="severity"
              name="severity"
              value={form.severity}
              onChange={handleChange}
            >
              <option value="SEV1">SEV1 - Critical</option>
              <option value="SEV2">SEV2 - High</option>
              <option value="SEV3">SEV3 - Medium</option>
              <option value="SEV4">SEV4 - Low</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="affectedService">Affected Service</label>
            <input
              className="form-control"
              id="affectedService"
              name="affectedService"
              value={form.affectedService}
              onChange={handleChange}
              required
              placeholder="e.g. payment-api"
            />
          </div>

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <button
            className="primary-button"
            type="submit"
            disabled={loading}
          >
            {loading ? "Creating Incident..." : "Create Incident"}
          </button>
        </form>
      </section>
    </>
  );
}

export default CreateIncidentPage;
