
import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";

import IncidentListPage from "./pages/IncidentListPage";
import CreateIncidentPage from "./pages/CreateIncidentPage";
import IncidentDetailPage from "./pages/IncidentDetailPage";

function Layout() {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          IRON<span>OPS</span>
        </div>

        <p className="sidebar-label">Workspace</p>

        <nav>
          <NavLink to="/" end className="sidebar-link">
            ◈ &nbsp; Incident Dashboard
          </NavLink>

          <NavLink to="/incidents/new" className="sidebar-link">
            + &nbsp; Create Incident
          </NavLink>
        </nav>

        <div style={{ marginTop: "40px" }}>
          <p className="sidebar-label">System</p>
          <div className="sidebar-link">
            <span style={{ color: "#22c55e" }}>●</span>
            &nbsp; API Connected
          </div>
        </div>
      </aside>

      <div className="main-content">
        <Routes>
          <Route path="/" element={<IncidentListPage />} />
          <Route path="/incidents/new" element={<CreateIncidentPage />} />
          <Route path="/incidents/:id" element={<IncidentDetailPage />} />
        </Routes>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}

export default App;

