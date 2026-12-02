import { useState } from "react";
import { Link } from "react-router-dom";
import { researchService } from "../../services/researchService";
import { extractErrorMessage } from "../../services/apiClient";
import { useAuth } from "../../context/AuthContext";
import { useWallet } from "../../context/WalletContext";
import { ArrowIcon } from "./ArrowIcon";

export function SearchPanel({ suggestions = [] }) {
  const { user } = useAuth();
  const { refreshWallet, getTariffCredits } = useWallet();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState([]);

  const estimatedCredits = getTariffCredits("legal_search");

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setError("Enter a legal research query to search.");
      return;
    }

    if (!user) {
      setError("Sign in to your JURION account to run authenticated legal searches.");
      return;
    }

    setBusy(true);
    setError("");
    setResults([]);
    try {
      const payload = await researchService.search(trimmed);
      setResults(payload.docs || []);
      await refreshWallet();
      if (!payload.docs?.length) {
        setError("No matching documents were returned for this search.");
      }
    } catch (caught) {
      setError(extractErrorMessage(caught, "Legal search is currently unavailable."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="search-panel">
      <form className="search-form" onSubmit={handleSubmit}>
        <label className="visually-hidden" htmlFor="research-query">
          Search Indian case law
        </label>
        <span className="search-glass" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 4.5 4.5" />
          </svg>
        </span>
        <input
          id="research-query"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter a case, citation, article or legal issue..."
          maxLength={500}
        />
        <button className="search-submit" type="submit" disabled={busy}>
          {busy ? "…" : (
            <>
              <span>Search</span>
              <ArrowIcon />
            </>
          )}
        </button>
      </form>
      {user && estimatedCredits !== null && (
        <div className="search-box-foot">
          <span>Estimated charge: {estimatedCredits} credits per search</span>
          <span>Reserved before execution · Released on failure</span>
        </div>
      )}
      {suggestions.length > 0 && (
        <div className="search-suggestions" aria-label="Example legal searches">
          <span>Try</span>
          {suggestions.map((suggestion) => (
            <button
              className="search-suggestion"
              key={suggestion}
              onClick={() => {
                setQuery(suggestion);
                setError("");
                setResults([]);
              }}
              type="button"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
      {(error || results.length > 0) && (
        <div className="search-feedback" aria-live="polite">
          {error && <p className="search-error">{error}</p>}
          {results.map((doc, index) => (
            <article className="result-item" key={`${doc.tid || index}`}>
              <strong>{doc.title || "Untitled legal document"}</strong>
              {doc.court && <span>{doc.court}</span>}
              {doc.headline && <p>{doc.headline}</p>}
              {doc.tid && (
                <div style={{ display: "flex", gap: "16px", marginTop: "4px" }}>
                  {doc.caseRecord
                    ? <Link to={`/app/case/${encodeURIComponent(doc.tid)}`}>View case details</Link>
                    : <Link to={`/app/judgment/${doc.tid}`}>Open in JURION Viewer</Link>}
                  {!doc.caseRecord && doc.sourceUrl && (
                    <a href={doc.sourceUrl} target="_blank" rel="noreferrer">Original source</a>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

