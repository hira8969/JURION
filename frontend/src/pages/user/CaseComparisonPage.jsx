import { useState } from "react";
import { aiService } from "../../services/aiService";
import { extractErrorMessage } from "../../services/apiClient";
import { useWallet } from "../../context/WalletContext";

export function CaseComparisonPage() {
  const { refreshWallet, getTariffCredits } = useWallet();
  const [caseOneText, setCaseOneText] = useState("");
  const [caseTwoText, setCaseTwoText] = useState("");
  const [query, setQuery] = useState("Compare ratio decidendi, supporting holdings, and distinguishing facts.");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const idempotencyKey = typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `case-comparison-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const data = await aiService.compareCases({ caseOneText, caseTwoText, query }, { idempotencyKey });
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
          <span className="eyebrow">PRECEDENT COMPARISON</span>
          <h1>Case Comparison</h1>
          <p>Compare two judgments side by side to identify alignment, conflicts, and distinguishing facts.</p>
        </div>
        <span className="credit-pill">Estimated Charge: {getTariffCredits("case_comparison") ?? 45} credits</span>
      </div>
      <div className="panel">
        {error && <div className="alert alert-error">{error}</div>}
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="c1">Judgment / Case 1 Text</label>
              <textarea id="c1" rows="7" required value={caseOneText} onChange={(e) => setCaseOneText(e.target.value)} />
            </div>
            <div className="form-field">
              <label htmlFor="c2">Judgment / Case 2 Text</label>
              <textarea id="c2" rows="7" required value={caseTwoText} onChange={(e) => setCaseTwoText(e.target.value)} />
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="cmp-q">Comparison Objective</label>
            <input id="cmp-q" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? "Comparing..." : "Compare Judgments"}
          </button>
        </form>
      </div>
      {result && (
        <div className="panel">
          <h3>Comparison Report</h3>
          <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.75 }}>{result.answer}</div>
        </div>
      )}
    </div>
  );
}

