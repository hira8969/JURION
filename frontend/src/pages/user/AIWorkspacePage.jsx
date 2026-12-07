import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { aiService } from "../../services/aiService";
import { researchService } from "../../services/researchService";
import { extractErrorMessage } from "../../services/apiClient";
import { useWallet } from "../../context/WalletContext";

const WORKSPACE_MODES = [
  { id: "legal_search", label: "Legal Search", description: "Find judgments, cases and citations.", tariff: "legal_search" },
  { id: "analysis", label: "AI Analysis", description: "Analyse judgments and legal documents.", tariff: "judgment_analysis" },
  { id: "comparison", label: "Case Comparison", description: "Compare holdings across judgments.", tariff: "case_comparison" },
  { id: "research", label: "Legal Research", description: "Research provisions and precedents.", tariff: "citation_research" },
];

const STARTERS = {
  legal_search: ["Article 21 right to privacy", "Bail principles under Section 483 BNSS"],
  analysis: ["Analyse the material facts and ratio of this judgment", "What issues did the court decide?"],
  comparison: ["Compare the ratio and distinguishable facts", "How did each court interpret Article 21?"],
  research: ["Research the scope of Article 21", "Find authorities on natural justice"],
};

function makeKey() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `ai-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function downloadText(content, fileName) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function AIWorkspacePage() {
  const location = useLocation();
  const { refreshWallet, getTariffCredits } = useWallet();
  const [mode, setMode] = useState("analysis");
  const [analysisMode, setAnalysisMode] = useState("judgment_analysis");
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState("");
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingText, setEditingText] = useState("");
  const [files, setFiles] = useState([]);
  const [caseOneText, setCaseOneText] = useState("");
  const [caseTwoText, setCaseTwoText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showSources, setShowSources] = useState(true);
  const [pendingMode, setPendingMode] = useState(null);
  const controllerRef = useRef(null);
  const inFlightRef = useRef(false);
  const lastRequestRef = useRef(null);
  const endRef = useRef(null);
  const activeMode = WORKSPACE_MODES.find((item) => item.id === mode);

  async function loadConversations() {
    try { setConversations(await aiService.getConversations()); } catch { /* Show the workspace even if history is offline. */ }
  }

  useEffect(() => {
    loadConversations();
    return () => controllerRef.current?.abort();
  }, []);

  useEffect(() => {
    const initialConversationId = location.state?.conversationId;
    if (initialConversationId) openConversation(initialConversationId);
    else if (location.state?.mode) {
      setMode(location.state.mode);
      setPendingMode(location.state.mode);
    } else {
      setPendingMode(null);
    }
  }, [location.state?.conversationId, location.state?.mode]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  function startNewChat(nextMode = mode) {
    controllerRef.current?.abort();
    setMode(nextMode);
    setPendingMode(null);
    setActiveConversationId(null);
    setMessages([]);
    setQuery("");
    setFiles([]);
    setCaseOneText("");
    setCaseTwoText("");
    setError("");
    setNotice("");
    lastRequestRef.current = null;
  }

  async function openConversation(id) {
    setError("");
    try {
      const conversation = await aiService.getConversation(id);
      setActiveConversationId(conversation._id);
      setMessages(conversation.messages || []);
      setPendingMode(null);
      const foundMode = conversation.mode === "citation_research" ? "research"
        : conversation.mode === "case_comparison" ? "comparison"
          : conversation.mode === "judgment_analysis" || conversation.mode === "document_analysis" ? "analysis" : "analysis";
      setMode(foundMode);
      if (conversation.mode === "document_analysis" || conversation.mode === "judgment_analysis") setAnalysisMode(conversation.mode);
    } catch (caught) {
      setError(extractErrorMessage(caught, "Unable to open this conversation."));
    }
  }

  async function submitPrompt(prompt = query, { regenerate = false } = {}) {
    if (!prompt.trim() || inFlightRef.current) return;
    inFlightRef.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    const controller = new AbortController();
    controllerRef.current = controller;
    const previousRequest = regenerate ? lastRequestRef.current : null;
    const submissionMode = previousRequest?.mode || mode;
    const chatMode = pendingMode || submissionMode;

    const assistantMessage = { role: "assistant", content: "", citations: [], createdAt: new Date().toISOString(), streaming: true };
    if (!regenerate) setMessages((current) => [...current, { role: "user", content: prompt.trim(), createdAt: new Date().toISOString() }, assistantMessage]);
    else setMessages((current) => [...current.slice(0, -1), assistantMessage]);
    setQuery("");

    try {
      if (submissionMode === "legal_search") {
        lastRequestRef.current = null;
        const result = await researchService.search(prompt.trim());
        const citations = (result.docs || []).map((doc) => ({
          title: doc.title,
          documentId: doc.tid,
          sourceUrl: doc.sourceUrl,
          excerpt: doc.headline || doc.court || "Case record",
          verified: true,
        }));
        const answer = citations.length ? `Found ${citations.length} matching case record${citations.length === 1 ? "" : "s"}. Review the linked sources below.` : "No matching cases were found. Try a case name, citation, court, or legal issue.";
        setMessages((current) => [...current.slice(0, -1), { ...assistantMessage, content: answer, citations, streaming: false }]);
        setNotice("Search saved to Research History.");
        await refreshWallet();
      } else {
        let documents = [];
        if (previousRequest?.request) {
          documents = null;
        } else if (files.length) {
          setNotice("Reading your documents securely…");
          documents = await aiService.extractDocuments(files);
        }
        const primaryText = previousRequest?.request.documentText || (chatMode === "comparison"
          ? (documents?.[0]?.text || caseOneText)
          : (documents?.map((doc) => `Document: ${doc.title}\n${doc.text}`).join("\n\n") || caseOneText));
        const secondaryText = previousRequest?.request.secondCaseText || (chatMode === "comparison"
          ? (documents?.slice(1).map((doc, index) => `Judgment ${index + 2}: ${doc.title}\n${doc.text}`).join("\n\n") || caseTwoText)
          : caseTwoText);
        const currentMode = chatMode;
        const backendMode = previousRequest?.request.mode || (currentMode === "analysis" ? (analysisMode === "document_analysis" ? analysisMode : "judgment_analysis") : currentMode === "comparison" ? "case_comparison" : currentMode === "research" ? "citation_research" : "ask");
        const request = previousRequest?.request
          ? { ...previousRequest.request, query: prompt.trim(), conversationId: activeConversationId }
          : { mode: backendMode, query: prompt.trim(), documentText: primaryText, secondCaseText: secondaryText, conversationId: activeConversationId };
        if (primaryText.length > 100000 || secondaryText.length > 300000) {
          throw new Error("This request contains too much source text. Split the documents into smaller uploads.");
        }
        if (submissionMode === "comparison" && (!primaryText.trim() || !secondaryText.trim())) {
          throw new Error("Add text for both judgments, or attach two judgment files, to compare them.");
        }
        const requestKey = previousRequest?.idempotencyKey || makeKey();
        lastRequestRef.current = { request, mode: chatMode, analysisMode, idempotencyKey: requestKey };
        setNotice("");
        const result = await aiService.askStream(request, {
          signal: controller.signal,
          idempotencyKey: requestKey,
          onDelta: (text) => setMessages((current) => {
            const next = [...current];
            const index = next.length - 1;
            next[index] = { ...next[index], content: `${next[index].content}${text}` };
            return next;
          }),
        });
        setPendingMode(null);
        setActiveConversationId(result.conversationId);
        setMessages((current) => {
          const next = [...current];
          next[next.length - 1] = { ...next[next.length - 1], content: result.answer || next[next.length - 1].content, citations: result.citations || [], streaming: false };
          return next;
        });
        setFiles([]);
        setCaseOneText("");
        setCaseTwoText("");
        await refreshWallet();
        await loadConversations();
      }
    } catch (caught) {
      const message = controller.signal.aborted ? "Response cancelled. Any reserved credits will be released." : extractErrorMessage(caught);
      setError(message);
      setMessages((current) => {
        if (!current.length) return current;
        const next = [...current];
        next[next.length - 1] = { ...next[next.length - 1], streaming: false };
        return next;
      });
      await refreshWallet();
    } finally {
      inFlightRef.current = false;
      controllerRef.current = null;
      setBusy(false);
    }
  }

  function regenerate() {
    const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");
    if (!lastUserMessage) return;
    const prior = lastRequestRef.current;
    if (prior) {
      setMode(prior.mode);
      setAnalysisMode(prior.analysisMode);
      // The latest conversation turn carries context; regenerate the last user prompt with a fresh charge.
    }
    submitPrompt(lastUserMessage.content, { regenerate: true });
  }

  function useStarter(starter) {
    setQuery(starter);
  }

  async function copyAnswer(content) {
    try {
      await navigator.clipboard.writeText(content);
      setNotice("Answer copied.");
    } catch {
      setError("Clipboard access is unavailable in this browser.");
    }
  }

  function selectFiles(event) {
    const chosen = Array.from(event.target.files || []).slice(0, 4);
    setFiles(chosen);
    if ((event.target.files || []).length > 4) setError("Attach up to four source documents at once.");
    else setError("");
  }

  return (
    <div className="ai-workspace-page">
      <aside className="ai-chat-sidebar">
        <button className="button button-primary ai-new-chat" type="button" onClick={() => startNewChat()}>
          <span aria-hidden="true">＋</span> New Chat
        </button>
        <div className="ai-history-heading">CHAT HISTORY</div>
        {conversations.length === 0 ? (
          <p className="ai-history-empty">Your saved conversations will appear here.</p>
        ) : (
          <div className="ai-history-list">
            {conversations.map((conversation) => (
              <button
                type="button"
                key={conversation._id}
                className={`ai-history-item${activeConversationId === conversation._id ? " active" : ""}`}
                onClick={() => openConversation(conversation._id)}
              >
                <strong>{conversation.title || "New conversation"}</strong>
                <span>{conversation.mode?.replace(/_/g, " ")}</span>
              </button>
            ))}
          </div>
        )}
        <Link to="/app/history" className="ai-history-link">Open research history →</Link>
      </aside>

      <section className="ai-chat-main">
        <header className="ai-workspace-header">
          <div>
            <span className="eyebrow">JURION LEGAL INTELLIGENCE</span>
            <h1>AI Workspace</h1>
            <p>Ask, analyse, compare, and research in one conversation.</p>
          </div>
        </header>

        <div className="ai-mode-grid" aria-label="Choose a legal research mode">
          {WORKSPACE_MODES.map((item) => (
            <button type="button" key={item.id} className={`ai-mode-card${(pendingMode || mode) === item.id ? " active" : ""}`} onClick={() => { setMode(item.id); setPendingMode(item.id); setError(""); }}>
              <strong>{item.label}</strong>
              <span>{item.description}</span>
            </button>
          ))}
        </div>

        <div className={`ai-chat-thread${messages.length ? " has-messages" : ""}`}>
          {messages.length === 0 ? (
            <div className="ai-welcome">
              <span className="ai-welcome-mark">J</span>
              <h2>What would you like to work on?</h2>
              <p>Use verified legal materials and review the cited sources alongside each answer.</p>
              <div className="ai-starter-list">
                {(STARTERS[mode] || STARTERS.analysis).map((starter) => (
                  <button type="button" key={starter} onClick={() => useStarter(starter)}>{starter}<span>↗</span></button>
                ))}
              </div>
            </div>
          ) : messages.map((message, index) => (
            <article className={`ai-chat-message ${message.role}`} key={`${message.createdAt || index}-${index}`}>
              <div className="ai-message-avatar">{message.role === "assistant" ? "J" : "You"}</div>
              <div className="ai-message-body">
                <div className="ai-message-label">{message.role === "assistant" ? "JURION AI" : "You"}</div>
                {message.role === "user" && editingIndex === index ? (
                  <div className="form-grid" style={{ gap: "8px", marginTop: "6px" }}>
                    <textarea
                      rows={3}
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      disabled={busy}
                    />
                    <div className="ai-answer-actions">
                      <button
                        type="button"
                        disabled={busy || !editingText.trim()}
                        onClick={() => {
                          const nextPrompt = editingText.trim();
                          setEditingIndex(null);
                          setEditingText("");
                          submitPrompt(nextPrompt);
                        }}
                      >
                        Save &amp; Send
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setEditingIndex(null);
                          setEditingText("");
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="ai-message-content">{message.content || (message.streaming ? "Thinking…" : "")}</div>
                )}
                {message.streaming && <span className="ai-stream-cursor" aria-label="Generating response" />}
                {message.role === "user" && editingIndex !== index && message.content && (
                  <div className="ai-answer-actions">
                    <button type="button" onClick={() => copyAnswer(message.content)}>Copy</button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEditingIndex(index);
                        setEditingText(message.content);
                      }}
                    >
                      Edit
                    </button>
                  </div>
                )}
                {message.role === "assistant" && message.citations?.length > 0 && (
                  <div className="ai-source-section">
                    <button type="button" className="ai-source-toggle" onClick={() => setShowSources((value) => !value)}>
                      Sources &amp; citations <span>{message.citations.length}</span> {showSources ? "⌃" : "⌄"}
                    </button>
                    {showSources && <div className="ai-source-list">
                      {message.citations.map((citation, citationIndex) => (
                        <article className="ai-source-card" key={`${citation.documentId || citation.title}-${citationIndex}`}>
                          <strong>{citation.title || "Legal source"}</strong>
                          <p>{citation.excerpt}</p>
                          {citation.sourceUrl && <a href={citation.sourceUrl} target="_blank" rel="noreferrer">Open source ↗</a>}
                        </article>
                      ))}
                    </div>}
                  </div>
                )}
                {message.role === "assistant" && !message.streaming && message.content && (
                  <div className="ai-answer-actions">
                    <button type="button" onClick={() => copyAnswer(message.content)}>Copy</button>
                    <button type="button" onClick={() => downloadText(message.content, "jurion-research-answer.txt")}>Download</button>
                    {index === messages.length - 1 && <button type="button" onClick={regenerate}>Regenerate</button>}
                  </div>
                )}
              </div>
            </article>
          ))}
          <div ref={endRef} />
        </div>

        <div className="ai-composer-wrap">
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {notice && <div className="ai-workspace-notice" role="status">{notice}</div>}
          {mode === "analysis" && (
            <div className="ai-composer-tools">
              <label htmlFor="analysis-kind">Analysis type</label>
              <select id="analysis-kind" value={analysisMode} onChange={(event) => setAnalysisMode(event.target.value)}>
                <option value="judgment_analysis">Judgment analysis</option>
                <option value="document_analysis">Legal document analysis</option>
              </select>
            </div>
          )}
          {(mode === "comparison" || pendingMode === "comparison") && (
            <div className="ai-case-inputs">
              <textarea aria-label="First judgment text" rows="3" placeholder="Paste the first judgment or attach it below…" value={caseOneText} onChange={(event) => setCaseOneText(event.target.value)} />
              <textarea aria-label="Second judgment text" rows="3" placeholder="Paste the second judgment or attach it below…" value={caseTwoText} onChange={(event) => setCaseTwoText(event.target.value)} />
            </div>
          )}
          {files.length > 0 && <div className="ai-attachment-list">{files.map((file) => <span key={`${file.name}-${file.lastModified}`}>📄 {file.name}<button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles((current) => current.filter((item) => item !== file))}>×</button></span>)}</div>}
          <form className="ai-composer" onSubmit={(event) => { event.preventDefault(); submitPrompt(); }}>
            <label className="ai-attach-button" title="Attach documents">
              <input type="file" multiple accept=".txt,.pdf,.docx,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={selectFiles} disabled={busy} />
              <span aria-hidden="true">＋</span><span>Attach</span>
            </label>
            <textarea
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); submitPrompt(); } }}
              placeholder={mode === "legal_search" ? "Search judgments, citations or legal issues…" : "Ask a legal question or give JURION a task…"}
              rows="2"
              disabled={busy}
              aria-label="Message JURION AI"
            />
            {busy ? <button type="button" className="ai-send-button stop" onClick={() => controllerRef.current?.abort()} aria-label="Cancel response">■</button>
              : <button type="submit" className="ai-send-button" disabled={!query.trim()} aria-label="Send message">↑</button>}
          </form>
          <p className="ai-composer-footnote">AI can make mistakes. Verify important legal authorities against the cited source.</p>
        </div>
      </section>
    </div>
  );
}
