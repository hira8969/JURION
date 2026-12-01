import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { SearchPanel } from "../../components/common/SearchPanel";
import { researchService } from "../../services/researchService";
import { extractErrorMessage } from "../../services/apiClient";
import { useNotification } from "../../context/NotificationContext";

export function LegalSearchPage() {
  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">INDIAN KANOON CONNECTOR</span>
          <h1>Legal Case Law Search</h1>
          <p>Search judgments by citation, case name, court, or constitutional provision.</p>
        </div>
      </div>
      <div className="panel">
        <SearchPanel suggestions={["Article 21", "Section 482 CrPC", "Basic structure doctrine", "Arbitration Act Section 11"]} />
      </div>
    </div>
  );
}

export function JudgmentViewerPage() {
  const { id } = useParams();
  const { notify } = useNotification();
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    researchService
      .getDocument(id)
      .then(setDoc)
      .catch((err) => setError(extractErrorMessage(err, "Unable to load judgment.")))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSave() {
    if (!doc) return;
    try {
      await researchService.saveJudgment({
        documentId: doc.tid,
        title: doc.title,
        court: doc.court,
        citation: doc.citation,
        sourceUrl: doc.sourceUrl,
      });
      notify("Judgment saved to your workspace.");
    } catch (err) {
      notify(extractErrorMessage(err));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">JUDGMENT VIEWER · #{id}</span>
          <h1>{doc?.title || "Judgment Document"}</h1>
          {doc?.court && <p>{doc.court} · {doc.attribution}</p>}
        </div>
        {doc && (
          <div style={{ display: "flex", gap: "10px" }}>
            <button type="button" className="button button-primary" onClick={handleSave}>Save Judgment</button>
            <a className="button button-outline" href={doc.sourceUrl} target="_blank" rel="noreferrer">Original Source ↗</a>
          </div>
        )}
      </div>
      <div className="panel">
        {loading && <p>Retrieving judgment...</p>}
        {error && <div className="alert alert-error">{error}</div>}
        {doc && <div style={{ lineHeight: 1.8, whiteSpace: "pre-wrap" }}>{doc.plainText || "No text available."}</div>}
      </div>
    </div>
  );
}

