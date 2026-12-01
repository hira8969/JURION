import { useState } from "react";
import { aiService } from "../../services/aiService";
import { extractErrorMessage } from "../../services/apiClient";
import { useWallet } from "../../context/WalletContext";

export function DocumentAnalysisPage() {
  const { refreshWallet, getTariffCredits } = useWallet();
  const [file, setFile] = useState(null);
  const [documentText, setDocumentText] = useState("");
  const [query, setQuery] = useState("Summarise key clauses, obligations, risks, and statutory references.");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      let data;
      if (file) {
        const formData = new FormData();
        formData.append("document", file);
        formData.append("query", query);
        if (documentText) formData.append("documentText", documentText);
        data = await aiService.analyseDocument(formData, true);
      } else {
        data = await aiService.analyseDocument({ documentText, query }, false);
      }
      setResult(data);
      await refreshWallet();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Confidential document intelligence</span>
          <h1>Document Analysis</h1>
          <p>Upload a plain text document or paste its contents for analysis.</p>
        </div>
        <span className="credit-pill">Estimated Charge: {getTariffCredits("document_analysis") ?? 40} credits</span>
      </div>
      <div className="panel">
        {error && <div className="alert alert-error">{error}</div>}
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="doc-file">Upload a document (.txt)</label>
            <input id="doc-file" type="file" accept=".txt,text/plain" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <small className="form-help">TXT files are supported for upload. For PDF, Word, or other formats, paste the document text below.</small>
          </div>
          <div className="form-field">
            <label htmlFor="doc-text">Or Paste Document Text</label>
            <textarea id="doc-text" rows="6" value={documentText} onChange={(e) => setDocumentText(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="doc-query">Analysis Focus</label>
            <input id="doc-query" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? "Analysing Document..." : "Analyse Document"}
          </button>
        </form>
      </div>
      {result && (
        <div className="panel">
          <h3>Analysis Report</h3>
          <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.75 }}>{result.answer}</div>
        </div>
      )}
    </div>
  );
}

