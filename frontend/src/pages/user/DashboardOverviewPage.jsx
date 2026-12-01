import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useWallet } from "../../context/WalletContext";
import { researchService } from "../../services/researchService";

export function DashboardOverviewPage() {
  const { user } = useAuth();
  const { wallet } = useWallet();
  const [history, setHistory] = useState([]);
  const [saved, setSaved] = useState([]);

  useEffect(() => {
    researchService.getHistory().then(setHistory).catch(() => {});
    researchService.getSavedJudgments().then(setSaved).catch(() => {});
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Research workspace</span>
          <h1>{user?.name ? `${user.name} workspace` : "Research workspace"}</h1>
          <p>Search case law, review recent research, and manage saved judgments.</p>
        </div>
        <Link to="/app/search" className="button button-primary">New Legal Search</Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Available Credits</div>
          <div className="stat-value">{wallet ? wallet.availableCredits.toLocaleString("en-IN") : "0"}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Reserved Credits</div>
          <div className="stat-value">{wallet ? wallet.reservedCredits.toLocaleString("en-IN") : "0"}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Saved Judgments</div>
          <div className="stat-value">{saved.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Research Activities</div>
          <div className="stat-value">{history.length}</div>
        </div>
      </div>

      <div className="panel">
        <h2>Research tools</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
          <Link to="/app/search" className="button button-outline">Case Law Search</Link>
          <Link to="/app/ai" className="button button-outline">Ask JURION AI</Link>
          <Link to="/app/document-analysis" className="button button-outline">Analyse Document</Link>
          <Link to="/app/case-comparison" className="button button-outline">Compare Cases</Link>
          <Link to="/app/wallet" className="button button-red">Top Up Credits</Link>
        </div>
      </div>

      <div className="panel">
        <h3>Recent Research Activity</h3>
        {history.length === 0 ? (
          <p className="text-muted">No research activity recorded yet.</p>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Query</th>
                  <th>Credits</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 8).map((item) => (
                  <tr key={item._id}>
                    <td><span className="badge">{item.type}</span></td>
                    <td>{item.query}</td>
                    <td>{item.creditsCharged}</td>
                    <td>{new Date(item.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

