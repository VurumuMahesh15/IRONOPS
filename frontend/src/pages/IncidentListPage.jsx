
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getIncidents } from "../api/incidentApi";

function IncidentListPage() {
  const [incidents, setIncidents] = useState([]);
  const [status, setStatus] = useState("");
  const [severity, setSeverity] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchIncidents = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getIncidents();
        setIncidents(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchIncidents();
  }, []);

  const filteredIncidents = incidents.filter((incident) => {
    const matchesStatus = !status || incident.status === status;
    const matchesSeverity = !severity || incident.severity === severity;

    return matchesStatus && matchesSeverity;
  });

  const total = incidents.length;
  const open = incidents.filter((item) => item.status === "OPEN").length;
  const acknowledged = incidents.filter(
    (item) => item.status === "ACKNOWLEDGED"
  ).length;
  const resolved = incidents.filter(
    (item) => item.status === "RESOLVED"
  ).length;

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Incident Dashboard</h1>
          <p className="page-subtitle">
            Monitor and manage your service incidents.
          </p>
        </div>

        <Link to="/incidents/new" className="primary-button">
          + Create Incident
        </Link>
      </header>

      <section className="stats-grid">
        <div className="stat-card total">
          <p className="stat-label">Total Incidents</p>
          <p className="stat-value">{total}</p>
        </div>

        <div className="stat-card open">
          <p className="stat-label">Open</p>
          <p className="stat-value">{open}</p>
        </div>

        <div className="stat-card acknowledged">
          <p className="stat-label">Acknowledged</p>
          <p className="stat-value">{acknowledged}</p>
        </div>

        <div className="stat-card resolved">
          <p className="stat-label">Resolved</p>
          <p className="stat-value">{resolved}</p>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>All Incidents</h2>
          <span className="page-subtitle">
            {filteredIncidents.length} results
          </span>
        </div>

        <div className="filters">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="ACKNOWLEDGED">Acknowledged</option>
            <option value="RESOLVED">Resolved</option>
          </select>

          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            aria-label="Filter by severity"
          >
            <option value="">All severities</option>
            <option value="SEV1">SEV1</option>
            <option value="SEV2">SEV2</option>
            <option value="SEV3">SEV3</option>
            <option value="SEV4">SEV4</option>
          </select>
        </div>

        {loading && <div className="empty-state">Loading incidents...</div>}

        {error && (
          <div className="empty-state error-message" role="alert">
            {error}
          </div>
        )}

        {!loading && !error && filteredIncidents.length === 0 && (
          <div className="empty-state">No incidents found.</div>
        )}

        {!loading && !error && filteredIncidents.length > 0 && (
          <div className="table-wrapper">
            <table className="incident-table">
              <thead>
                <tr>
                  <th>Incident</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Affected Service</th>
                  <th>Created</th>
                </tr>
              </thead>

              <tbody>
                {filteredIncidents.map((incident) => (
                  <tr key={incident._id}>
                    <td>
                      <Link
                        className="incident-title"
                        to={`/incidents/${incident._id}`}
                      >
                        {incident.title}
                      </Link>
                    </td>

                    <td>
                      <span
                        className={`badge ${incident.severity.toLowerCase()}`}
                      >
                        {incident.severity}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`badge status-${incident.status.toLowerCase()}`}
                      >
                        {incident.status}
                      </span>
                    </td>

                    <td>{incident.affectedService}</td>

                    <td>
                      {new Date(incident.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

export default IncidentListPage;

