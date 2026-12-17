
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getIncidentById,
  acknowledgeIncident,
  addIncidentNote,
  resolveIncident,
} from "../api/incidentApi";

function IncidentDetailPage() {
  const { id } = useParams();

  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const [acknowledgedBy, setAcknowledgedBy] = useState("");
  const [note, setNote] = useState("");
  const [resolutionSummary, setResolutionSummary] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchIncident = useCallback(async () => {
    try {
      const data = await getIncidentById(id);
      setIncident(data);
      setError("");
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, [id]);

  useEffect(() => {
    let ignore = false;

    const loadIncident = async () => {
      try {
        const data = await getIncidentById(id);

        if (!ignore) {
          setIncident(data);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadIncident();

    return () => {
      ignore = true;
    };
  }, [id]);

  const handleAcknowledge = async (e) => {
    e.preventDefault();
    setSaving(true);
    setActionError("");

    try {
      const updated = await acknowledgeIncident(id, acknowledgedBy);
      setIncident(updated);
      setAcknowledgedBy("");
    } catch (err) {
      setActionError(err.message);
      if (err.status === 409) await fetchIncident();
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!note.trim()) return;

    setSaving(true);
    setActionError("");

    try {
      const updated = await addIncidentNote(id, note.trim());
      setIncident(updated);
      setNote("");
    } catch (err) {
      setActionError(err.message);
      if (err.status === 409) await fetchIncident();
    } finally {
      setSaving(false);
    }
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    if (!resolutionSummary.trim()) return;

    setSaving(true);
    setActionError("");

    try {
      const updated = await resolveIncident(id, resolutionSummary.trim());
      setIncident(updated);
      setResolutionSummary("");
    } catch (err) {
      setActionError(err.message);
      if (err.status === 409) await fetchIncident();
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="empty-state">Loading incident...</div>;
  }

  if (error || !incident) {
    return (
      <>
        <Link to="/" className="back-link">
          ← Back to Dashboard
        </Link>
        <section className="panel empty-state">
          <h2>Incident Not Found</h2>
          <p>{error || "The requested incident could not be found."}</p>
        </section>
      </>
    );
  }

  return (
    <>
      <Link to="/" className="back-link">
        ← Back to Dashboard
      </Link>

      <header className="page-header">
        <div>
          <h1>{incident.title}</h1>
          <p className="page-subtitle">
            Incident details and investigation history
          </p>
        </div>

        <span className={`badge status-${incident.status.toLowerCase()}`}>
          {incident.status}
        </span>
      </header>

      <section className="detail-grid">
        <div className="detail-card">
          <h3>SEVERITY</h3>
          <p>
            <span className={`badge ${incident.severity.toLowerCase()}`}>
              {incident.severity}
            </span>
          </p>
        </div>

        <div className="detail-card">
          <h3>STATUS</h3>
          <p>{incident.status}</p>
        </div>

        <div className="detail-card">
          <h3>AFFECTED SERVICE</h3>
          <p>{incident.affectedService}</p>
        </div>

        <div className="detail-card">
          <h3>CREATED</h3>
          <p>{new Date(incident.createdAt).toLocaleString()}</p>
        </div>

        <div className="detail-card">
          <h3>ACKNOWLEDGED BY</h3>
          <p>{incident.acknowledgedBy || "Not yet acknowledged"}</p>
        </div>

        <div className="detail-card">
          <h3>ACKNOWLEDGED AT</h3>
          <p>
            {incident.acknowledgedAt
              ? new Date(incident.acknowledgedAt).toLocaleString()
              : "—"}
          </p>
        </div>
      </section>

      <section className="action-section">
        <h2>Description</h2>
        <p className="page-subtitle">
          {incident.description || "No description provided."}
        </p>
      </section>

      {incident.status === "OPEN" && (
        <section className="action-section">
          <h2>Acknowledge Incident</h2>

          <form onSubmit={handleAcknowledge}>
            <div className="form-group">
              <label htmlFor="acknowledgedBy">Acknowledged By</label>
              <input
                className="form-control"
                id="acknowledgedBy"
                value={acknowledgedBy}
                onChange={(e) => setAcknowledgedBy(e.target.value)}
                placeholder="Enter your name"
              />
            </div>

            <button className="primary-button" disabled={saving}>
              {saving ? "Saving..." : "Acknowledge Incident"}
            </button>
          </form>
        </section>
      )}

      {incident.status !== "RESOLVED" && (
        <section className="action-section">
          <h2>Investigation Notes</h2>

          {incident.notes?.length > 0 ? (
            incident.notes.map((item) => (
              <article className="note-item" key={item._id}>
                <p>{item.body}</p>
                <small>
                  {new Date(item.createdAt).toLocaleString()}
                </small>
              </article>
            ))
          ) : (
            <p className="page-subtitle">No investigation notes yet.</p>
          )}

          <form onSubmit={handleAddNote}>
            <div className="form-group">
              <label htmlFor="note">Add Investigation Note</label>
              <textarea
                className="form-control"
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Describe your investigation findings..."
                required
              />
            </div>

            <button
              className="primary-button"
              disabled={saving || !note.trim()}
            >
              {saving ? "Saving..." : "Add Note"}
            </button>
          </form>
        </section>
      )}

      {incident.status === "ACKNOWLEDGED" && (
        <section className="action-section">
          <h2>Resolve Incident</h2>

          <form onSubmit={handleResolve}>
            <div className="form-group">
              <label htmlFor="resolutionSummary">
                Resolution Summary
              </label>
              <textarea
                className="form-control"
                id="resolutionSummary"
                value={resolutionSummary}
                onChange={(e) => setResolutionSummary(e.target.value)}
                placeholder="Describe how the incident was resolved..."
                required
              />
            </div>

            <button
              className="primary-button"
              disabled={saving || !resolutionSummary.trim()}
            >
              {saving ? "Resolving..." : "Resolve Incident"}
            </button>
          </form>
        </section>
      )}

      {incident.status === "RESOLVED" && (
        <section className="action-section">
          <h2>Resolution Summary</h2>
          <p>{incident.resolutionSummary || "No resolution summary."}</p>

          <p className="page-subtitle" style={{ marginTop: "14px" }}>
            Resolved at:{" "}
            {incident.resolvedAt
              ? new Date(incident.resolvedAt).toLocaleString()
              : "—"}
          </p>
        </section>
      )}

      {actionError && (
        <p className="error-message" role="alert">
          {actionError}
        </p>
      )}
    </>
  );
}

export default IncidentDetailPage;

