import { useEffect, useRef, useState } from "react";
import { aiService } from "../../services/aiService";
import { extractErrorMessage } from "../../services/apiClient";
import { useWallet } from "../../context/WalletContext";

const MODE_LABELS = {
  ask: { title: "JURION AI Assistant", subtitle: "Ask natural-language Indian legal research questions grounded in retrieved sources.", tariffKey: "ai_ask" },
  judgment_analysis: { title: "Judgment Analysis", subtitle: "Extract facts, issues, ratio decidendi, supporting precedents, and relevant paragraphs.", tariffKey: "judgment_analysis" },
  citation_research: { title: "Citation Research", subtitle: "Trace statutory provisions, precedents, and connected authorities.", tariffKey: "citation_research" },
  workspace: { title: "Research Workspace", subtitle: "Unified AI research notebook with conversation history and source verification.", tariffKey: "ai_ask" },
};

export function JurionAiPage({ mode = "ask" }) {
  const { refreshWallet, getTariffCredits } = useWallet();
  const activeMode = mode === "workspace" ? "ask" : mode;
  const meta = MODE_LABELS[mode] || MODE_LABELS.ask;
  const estimatedCredits = getTariffCredits(meta.tariffKey);

  const [query, setQuery] = useState("");
  const [documentText, setDocumentText] = useState("");
  const [conversations, setConversations] = useState([]);
  const [response, setResponse] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submissionRef = useRef(false);
  const requestControllerRef = useRef(null);

  useEffect(() => {
    aiService.getConversations().then(setConversations).catch(() => {});
    return () => requestControllerRef.current?.abort();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!query.trim() || submissionRef.current) return;
    submissionRef.current = true;
    const controller = new AbortController();
    requestControllerRef.current = controller;
    setBusy(true);
    setError("");
    try {
      const idempotencyKey = typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `judgment-analysis-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const requestOptions = mode === "judgment_analysis"
        ? { signal: controller.signal, timeout: 40000, headers: { "X-Idempotency-Key": idempotencyKey } }
        : { signal: controller.signal };
      const result = await aiService.ask({ mode: activeMode, query, documentText }, requestOptions);
      setResponse(result);
      await refreshWallet();
      aiService.getConversations().then(setConversations).catch(() => {});
    } catch (err) {
      setError(controller.signal.aborted
        ? "Analysis cancelled. The backend will release its credit reservation."
        : extractErrorMessage(err));
      await refreshWallet();
    } finally {
      submissionRef.current = false;
      requestControllerRef.current = null;
      setBusy(false);
    }
  }

  async function handleOpenSession(id) {
    setError("");
    try {
      const conv = await aiService.getConversation(id);
      const userMsg = [...(conv.messages || [])].reverse().find((m) => m.role === "user");
      const assistantMsg = [...(conv.messages || [])].reverse().find((m) => m.role === "assistant");
      if (userMsg) setQuery(userMsg.content);
      if (assistantMsg) {
        setResponse({
          answer: assistantMsg.content,
          citations: assistantMsg.citations || [],
          uncertaintyNote: assistantMsg.uncertaintyNote || "",
          fromHistory: true,
        });
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load saved AI session."));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">LEGAL INTELLIGENCE</span>
          <h1>{meta.title}</h1>
          <p>{meta.subtitle}</p>
        </div>
        {estimatedCredits !== null && <span className="credit-pill">Estimated Charge: {estimatedCredits} credits</span>}
      </div>

      <div className="panel">
        {error && <div className="alert alert-error">{error}</div>}
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="ai-query">Legal Question / Research Prompt</label>
            <textarea
              id="ai-query"
              rows="3"
              required
              placeholder="e.g., Explain the test of proportionality under Article 21..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="ai-context">Optional Judgment / Reference Text (for grounded analysis)</label>
            <textarea
              id="ai-context"
              rows="4"
              placeholder="Paste judgment excerpts or statutory text to ground the analysis..."
              value={documentText}
              onChange={(e) => setDocumentText(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button type="submit" className="button button-primary" disabled={busy}>
              {busy ? "Analysing..." : "Run JURION AI"}
            </button>
            {busy && (
              <button type="button" className="button button-outline" onClick={() => requestControllerRef.current?.abort()}>
                Cancel analysis
              </button>
            )}
          </div>
        </form>
      </div>

      {response && (
        <div className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
            <h3 style={{ margin: 0 }}>AI Research Output</h3>
            {response.fromHistory && <span className="badge">Saved Session · 0 Credits</span>}
          </div>
          {response.uncertaintyNote && <div className="alert alert-info">{response.uncertaintyNote}</div>}
          <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.75, fontSize: "14px" }}>{response.answer}</div>
          {response.citations?.length > 0 && (
            <div style={{ marginTop: "20px" }}>
              <h4>Retrieved Sources</h4>
              {response.citations.map((c, idx) => (
                <div className="result-item" key={idx}>
                  <strong>{c.title}</strong>
                  <p>{c.excerpt}</p>
                  {c.sourceUrl && <a href={c.sourceUrl} target="_blank" rel="noreferrer">Original source ↗</a>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {conversations.length > 0 && (
        <div className="panel">
          <h3>Recent AI Sessions</h3>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Title</th><th>Mode</th><th>Credits Used</th><th>Updated</th><th>Action</th></tr>
              </thead>
              <tbody>
                {conversations.map((c) => (
                  <tr key={c._id}>
                    <td>{c.title}</td>
                    <td><span className="badge">{c.mode}</span></td>
                    <td>{c.totalCreditsUsed}</td>
                    <td>{new Date(c.updatedAt).toLocaleString()}</td>
                    <td>
                      <button
                        type="button"
                        className="button button-outline button-small"
                        onClick={() => handleOpenSession(c._id)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

