import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useWallet } from "../../context/WalletContext";
import { researchService } from "../../services/researchService";
import { aiService } from "../../services/aiService";

export function DashboardOverviewPage() {
  const { user } = useAuth();
  const { wallet } = useWallet();
  const [history, setHistory] = useState([]);
  const [saved, setSaved] = useState([]);
  const [conversations, setConversations] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    researchService.getHistory().then(setHistory).catch(() => {});
    researchService.getSavedJudgments().then(setSaved).catch(() => {});
    aiService.getConversations().then(setConversations).catch(() => {});
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Research workspace</span>
          <h1>{user?.name ? `${user.name} workspace` : "Research workspace"}</h1>
          <p>Search, analyse, compare and research Indian law from one AI workspace.</p>
        </div>
        <Link to="/app/workspace" className="button button-primary">Open AI Workspace</Link>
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
        <div className="stat-card">
          <div className="stat-label">AI Conversations</div>
          <div className="stat-value">{conversations.length}</div>
        </div>
      </div>

      <section className="panel dashboard-ai-panel">
        <div className="dashboard-ai-heading">
          <div><span className="eyebrow">YOUR LEGAL AI DESK</span><h2>Choose a task to get started</h2></div>
          <Link to="/app/workspace" className="text-link">Open chat history →</Link>
        </div>
        <div className="dashboard-ai-modes">
          <Link to="/app/search" className="dashboard-ai-mode"><span className="dashboard-ai-icon">⌕</span><strong>Legal Search</strong><span>Cases, judgments, citations and provisions</span><b>Search cases →</b></Link>
          <button type="button" className="dashboard-ai-mode" onClick={() => navigate("/app/workspace", { state: { mode: "analysis" } })}><span className="dashboard-ai-icon">§</span><strong>AI Analysis</strong><span>Judgments, legal issues and documents</span><b>Start analysis →</b></button>
          <button type="button" className="dashboard-ai-mode" onClick={() => navigate("/app/workspace", { state: { mode: "comparison" } })}><span className="dashboard-ai-icon">⇄</span><strong>Case Comparison</strong><span>Compare holdings across judgments</span><b>Compare cases →</b></button>
          <button type="button" className="dashboard-ai-mode" onClick={() => navigate("/app/workspace", { state: { mode: "research" } })}><span className="dashboard-ai-icon">⌘</span><strong>Legal Research</strong><span>Bare Acts, sections and precedents</span><b>Research law →</b></button>
        </div>
      </section>

      <div className="panel">
        <div className="dashboard-ai-heading"><h3>Recent AI conversations</h3><Link to="/app/workspace" className="text-link">View all →</Link></div>
        {conversations.length === 0 ? <p className="text-muted">Your AI conversations will show here after your first chat.</p> : (
          <div className="dashboard-recent-chats">
            {conversations.slice(0, 5).map((conversation) => (
              <button type="button" key={conversation._id} onClick={() => navigate("/app/workspace", { state: { conversationId: conversation._id } })}>
                <span><strong>{conversation.title}</strong><small>{conversation.mode?.replace(/_/g, " ")} · {conversation.totalCreditsUsed} credits</small></span><span>Open →</span>
              </button>
            ))}
          </div>
        )}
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

