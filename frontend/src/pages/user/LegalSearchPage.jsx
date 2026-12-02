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
          <span className="eyebrow">INDIAN CASE LAW</span>
          <h1>Legal Case Law Search</h1>
          <p>Search judgments and court records by citation, case name, legal issue, or phrase.</p>
        </div>
      </div>
      <div className="panel">
        <SearchPanel suggestions={["Article 21", "Section 482 CrPC", "Basic structure doctrine", "Arbitration Act Section 11"]} />
      </div>
    </div>
  );
}

export function CaseRecordPage() {
  const { id } = useParams();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError("");
    researchService.getCaseRecord(id)
      .then(setRecord)
      .catch((err) => setError(extractErrorMessage(err, "Unable to load this case record.")))
      .finally(() => setLoading(false));
  }, [id]);

  const caseData = record?.caseData || {};
  const entityInfo = record?.entityInfo || {};
  const petitioners = Array.isArray(caseData.petitioners) ? caseData.petitioners : [];
  const respondents = Array.isArray(caseData.respondents) ? caseData.respondents : [];
  const judges = Array.isArray(caseData.judges) ? caseData.judges : [];
  const provisions = Array.isArray(caseData.provisions) ? caseData.provisions : [];

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">COURT CASE RECORD</span>
          <h1>{[petitioners.join(", "), respondents.join(", ")].filter(Boolean).join(" v. ") || id}</h1>
          <p>{caseData.courtCode || "Indian court"} · CNR {id}</p>
        </div>
      </div>
      <div className="panel">
        {loading && <p>Loading case details...</p>}
        {error && <div className="alert alert-error">{error}</div>}
        {record && (
          <div className="case-record-details">
            <div><strong>Status</strong><span>{caseData.caseStatus || "Not available"}</span></div>
            <div><strong>Case type</strong><span>{caseData.caseType || "Not available"}</span></div>
            <div><strong>Filing date</strong><span>{caseData.filingDate || "Not available"}</span></div>
            <div><strong>Decision date</strong><span>{caseData.decisionDate || "Not available"}</span></div>
            <div><strong>Next hearing</strong><span>{entityInfo.nextDateOfHearing || "Not available"}</span></div>
            {judges.length > 0 && <div><strong>Judges</strong><span>{judges.join(", ")}</span></div>}
            {petitioners.length > 0 && <div><strong>Petitioners</strong><span>{petitioners.join(", ")}</span></div>}
            {respondents.length > 0 && <div><strong>Respondents</strong><span>{respondents.join(", ")}</span></div>}
            {provisions.length > 0 && (
              <div><strong>Provisions</strong><span>{provisions.map((item) => `${item.act || "Act"} ${item.number || ""}`).join("; ")}</span></div>
            )}
            <p className="text-muted">Court records can change. Verify the current case status with the relevant court before relying on it.</p>
          </div>
        )}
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

