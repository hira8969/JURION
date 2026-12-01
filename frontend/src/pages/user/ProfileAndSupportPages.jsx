import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { userService } from "../../services/userService";
import { useNotification } from "../../context/NotificationContext";
import { extractErrorMessage } from "../../services/apiClient";

export function ProfileSettingsPage() {
  const { user, setUser } = useAuth();
  const { notify } = useNotification();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    userService.getSessions().then(setSessions).catch(() => {});
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    try {
      const updated = await userService.updateMe({ name, phone });
      setUser(updated);
      notify("Profile updated.");
    } catch (err) {
      notify(extractErrorMessage(err));
    }
  }

  async function handleRevokeAll() {
    await userService.revokeAllSessions();
    setSessions([]);
    notify("All other active sessions revoked.");
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">ACCOUNT &amp; SECURITY</span>
          <h1>Profile &amp; Settings</h1>
        </div>
      </div>
      <div className="panel" style={{ maxWidth: "620px" }}>
        <h2>Profile Information</h2>
        <form className="form-grid" onSubmit={handleSave}>
          <div className="form-field">
            <label htmlFor="prof-name">Full Name</label>
            <input id="prof-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="prof-email">Email</label>
            <input id="prof-email" disabled value={user?.email || ""} />
          </div>
          <div className="form-field">
            <label htmlFor="prof-phone">Phone</label>
            <input id="prof-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <button type="submit" className="button button-primary">Save Changes</button>
        </form>
      </div>
      <div className="panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <h3 style={{ margin: 0 }}>Active Sessions ({sessions.length})</h3>
          <button type="button" className="button button-outline button-small" onClick={handleRevokeAll}>
            Revoke All Sessions
          </button>
        </div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>IP Address</th><th>User Agent</th><th>Created</th></tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s._id}>
                  <td>{s.ipAddress || "—"}</td>
                  <td>{s.userAgent || "—"}</td>
                  <td>{new Date(s.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SupportPage() {
  const { notify } = useNotification();
  const [tickets, setTickets] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ category: "general", priority: "medium", subject: "", description: "" });

  async function load() {
    try {
      setTickets(await userService.listTickets());
    } catch (err) {
      setError(extractErrorMessage(err, "Could not load your support tickets."));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const ticket = await userService.createTicket({
        ...form,
        subject: form.subject.trim(),
        description: form.description.trim(),
      });
      setForm({ category: "general", priority: "medium", subject: "", description: "" });
      setTickets((current) => [ticket, ...current]);
      notify(`Ticket ${ticket.ticketNumber} submitted successfully.`);
    } catch (err) {
      setError(extractErrorMessage(err, "Ticket submission failed. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">HELP &amp; TICKETS</span>
          <h1>Support</h1>
        </div>
      </div>
      <div className="panel" style={{ maxWidth: "660px" }}>
        <h2>Raise a Support Ticket</h2>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="t-cat">Category</label>
              <select id="t-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="general">General</option>
                <option value="billing">Billing &amp; Credits</option>
                <option value="technical">Technical</option>
                <option value="legal_data">Legal Data</option>
                <option value="institution">Institution</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="t-pri">Priority</label>
              <select id="t-pri" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="t-sub">Subject</label>
            <input id="t-sub" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div className="form-field">
            <label htmlFor="t-desc">Description</label>
            <textarea id="t-desc" rows="4" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button type="submit" className="button button-primary" disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Ticket"}
          </button>
        </form>
      </div>
      <div className="panel">
        <h3>My Tickets</h3>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Ticket #</th><th>Subject</th><th>Category</th><th>Status</th><th>Updated</th></tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t._id}>
                  <td><strong>{t.ticketNumber}</strong></td>
                  <td>{t.subject}</td>
                  <td>{t.category}</td>
                  <td><span className="badge">{t.status}</span></td>
                  <td>{new Date(t.updatedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

