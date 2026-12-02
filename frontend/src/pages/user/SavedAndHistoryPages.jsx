import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { researchService } from "../../services/researchService";

export function SavedJudgmentsPage() {
  const [items, setItems] = useState([]);

  function load() {
    researchService.getSavedJudgments().then(setItems).catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRemove(id) {
    await researchService.deleteSavedJudgment(id);
    load();
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">BOOKMARKS &amp; CASE NOTES</span>
          <h1>Saved Judgments</h1>
        </div>
      </div>
      <div className="panel">
        {items.length === 0 ? (
          <p className="text-muted">No saved judgments yet. Save cases from Legal Search or Judgment Viewer.</p>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Title</th><th>Court</th><th>Folder</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id}>
                    <td><Link to={`/app/judgment/${item.documentId}`}><strong>{item.title}</strong></Link></td>
                    <td>{item.court || "—"}</td>
                    <td><span className="badge">{item.folderName}</span></td>
                    <td>
                      <button type="button" className="button button-outline button-small" onClick={() => handleRemove(item._id)}>
                        Remove
                      </button>
                    </td>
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

export function ResearchHistoryPage() {
  const [history, setHistory] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [loadingItem, setLoadingItem] = useState(false);
  const [deletingItemId, setDeletingItemId] = useState(null);
  const [historyError, setHistoryError] = useState("");

  useEffect(() => {
    researchService.getHistory().then(setHistory).catch(() => {});
  }, []);

  async function handleViewHistory(id) {
    setLoadingItem(true);
    try {
      const item = await researchService.getHistoryItem(id);
      setSelectedItem(item);
    } catch {
      // Ignore transient errors
    } finally {
      setLoadingItem(false);
    }
  }

  async function handleDeleteHistory(id) {
    setDeletingItemId(id);
    setHistoryError("");
    try {
      await researchService.deleteHistoryItem(id);
      setHistory((items) => items.filter((item) => item._id !== id));
      setSelectedItem((item) => (item?._id === id ? null : item));
    } catch (error) {
      setHistoryError(error?.response?.data?.error?.message || "Unable to delete this history entry. Please try again.");
    } finally {
      setDeletingItemId(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">ACTIVITY LOG</span>
          <h1>Research History</h1>
          <p>Revisit your past searches, judgments, and AI outputs anytime at 0 credits.</p>
        </div>
      </div>

      {selectedItem && (
        <div className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "12px" }}>
            <div>
              <span className="badge">Saved Result · 0 Credits</span>
              <h3 style={{ margin: "6px 0 0" }}>{selectedItem.query}</h3>
            </div>
            <button type="button" className="button button-outline button-small" onClick={() => setSelectedItem(null)}>
              Close
            </button>
          </div>

          {selectedItem.type === "legal_search" && (
            <div>
              {(selectedItem.cachedData?.docs || []).length === 0 ? (
                <p className="text-muted">No cached search results available for this older entry.</p>
              ) : (
                selectedItem.cachedData.docs.map((doc, idx) => (
                  <article className="result-item" key={doc.tid || idx}>
                    <strong>{doc.title || "Untitled legal document"}</strong>
                    {doc.court && <span>{doc.court}</span>}
                    {doc.headline && <p>{doc.headline}</p>}
                    {doc.sourceUrl && (
                      <a href={doc.sourceUrl} target="_blank" rel="noreferrer">
                        Original source ↗
                      </a>
                    )}
                  </article>
                ))
              )}
            </div>
          )}

          {selectedItem.type === "judgment_view" && (
            <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.75, fontSize: "14px" }}>
              {selectedItem.cachedData?.plainText || "No cached judgment text available for this older entry."}
            </div>
          )}

          {selectedItem.type !== "legal_search" && selectedItem.type !== "judgment_view" && (
            <div>
              {selectedItem.cachedData?.uncertaintyNote && (
                <div className="alert alert-info">{selectedItem.cachedData.uncertaintyNote}</div>
              )}
              <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.75, fontSize: "14px" }}>
                {selectedItem.cachedData?.answer || selectedItem.summary || "No cached answer available."}
              </div>
              {selectedItem.cachedData?.citations?.length > 0 && (
                <div style={{ marginTop: "16px" }}>
                  <h4>Retrieved Sources</h4>
                  {selectedItem.cachedData.citations.map((c, idx) => (
                    <div className="result-item" key={idx}>
                      <strong>{c.title}</strong>
                      <p>{c.excerpt}</p>
                      {c.sourceUrl && (
                        <a href={c.sourceUrl} target="_blank" rel="noreferrer">
                          Original source ↗
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="panel">
        {historyError && <div className="alert alert-error" role="alert">{historyError}</div>}
        {history.length === 0 ? <p className="text-muted">No research history entries found.</p> : <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Operation</th><th>Query</th><th>Credits</th><th>Status</th><th>Date</th><th>Action</th></tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h._id}>
                  <td><span className="badge">{h.type}</span></td>
                  <td>{h.query}</td>
                  <td>{h.creditsCharged}</td>
                  <td>{h.status}</td>
                  <td>{new Date(h.createdAt).toLocaleString()}</td>
                  <td>
                    <div className="history-actions">
                      <button
                        type="button"
                        className="button button-outline button-small history-view-button"
                        disabled={loadingItem}
                        onClick={() => handleViewHistory(h._id)}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        className="button button-outline button-small history-delete-button"
                        disabled={deletingItemId === h._id}
                        onClick={() => handleDeleteHistory(h._id)}
                      >
                        {deletingItemId === h._id ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
      </div>
    </div>
  );
}

