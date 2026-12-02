import { useEffect, useState } from "react";
import { extractErrorMessage } from "../../services/apiClient";
import { practiceManagementService } from "../../services/practiceManagementService";

const EMPTY_CLIENT = { name: "", email: "", phone: "", notes: "", followUpAt: "", status: "active" };
const EMPTY_MATTER = { clientId: "", title: "", caseNumber: "", court: "", status: "active", nextHearingAt: "", notes: "" };

function dateInputValue(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

function displayDate(value) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

export function ClientManagementPage() {
  const [clients, setClients] = useState([]);
  const [matters, setMatters] = useState([]);
  const [clientForm, setClientForm] = useState(EMPTY_CLIENT);
  const [matterForm, setMatterForm] = useState(EMPTY_MATTER);
  const [editingClientId, setEditingClientId] = useState("");
  const [editingMatterId, setEditingMatterId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadData() {
    try {
      const [clientList, matterList] = await Promise.all([
        practiceManagementService.listClients(),
        practiceManagementService.listMatters(),
      ]);
      setClients(clientList);
      setMatters(matterList);
      setMatterForm((current) => ({ ...current, clientId: current.clientId || clientList[0]?._id || "" }));
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load client records."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleClientSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      if (editingClientId) {
        await practiceManagementService.updateClient(editingClientId, clientForm);
        setNotice("Client details updated.");
      } else {
        await practiceManagementService.createClient(clientForm);
        setNotice("Client added.");
      }
      setEditingClientId("");
      setClientForm(EMPTY_CLIENT);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to save client."));
    } finally {
      setSaving(false);
    }
  }

  async function handleMatterSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      if (editingMatterId) {
        await practiceManagementService.updateMatter(editingMatterId, matterForm);
        setNotice("Matter details updated.");
      } else {
        await practiceManagementService.createMatter(matterForm);
        setNotice("Matter added.");
      }
      setEditingMatterId("");
      setMatterForm({ ...EMPTY_MATTER, clientId: clients[0]?._id || "" });
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to save matter."));
    } finally {
      setSaving(false);
    }
  }

  function editClient(client) {
    setEditingClientId(client._id);
    setClientForm({
      name: client.name || "",
      email: client.email || "",
      phone: client.phone || "",
      notes: client.notes || "",
      followUpAt: dateInputValue(client.followUpAt),
      status: client.status || "active",
    });
    setNotice("");
  }

  function editMatter(matter) {
    setEditingMatterId(matter._id);
    setMatterForm({
      clientId: matter.clientId?._id || matter.clientId || "",
      title: matter.title || "",
      caseNumber: matter.caseNumber || "",
      court: matter.court || "",
      status: matter.status || "active",
      nextHearingAt: dateInputValue(matter.nextHearingAt),
      notes: matter.notes || "",
    });
    setNotice("");
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">ADVOCATE WORKSPACE</span>
          <h1>Clients &amp; Matters</h1>
          <p>Keep client details, case records, and follow-up dates together.</p>
        </div>
        <span className="credit-pill">{clients.length} clients · {matters.length} matters</span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-info">{notice}</div>}
      {loading ? <div className="panel">Loading client records...</div> : (
        <>
          <div className="panel">
            <h2>{editingClientId ? "Edit client" : "Add a client"}</h2>
            <form className="form-grid" onSubmit={handleClientSubmit}>
              <div className="form-field">
                <label htmlFor="client-name">Client name</label>
                <input id="client-name" value={clientForm.name} maxLength="120" required onChange={(event) => setClientForm({ ...clientForm, name: event.target.value })} />
              </div>
              <div className="form-field">
                <label htmlFor="client-email">Email</label>
                <input id="client-email" type="email" value={clientForm.email} maxLength="254" onChange={(event) => setClientForm({ ...clientForm, email: event.target.value })} />
              </div>
              <div className="form-field">
                <label htmlFor="client-phone">Phone</label>
                <input id="client-phone" value={clientForm.phone} maxLength="40" onChange={(event) => setClientForm({ ...clientForm, phone: event.target.value })} />
              </div>
              <div className="form-field">
                <label htmlFor="client-follow-up">Follow-up date</label>
                <input id="client-follow-up" type="date" value={clientForm.followUpAt} onChange={(event) => setClientForm({ ...clientForm, followUpAt: event.target.value })} />
              </div>
              <div className="form-field">
                <label htmlFor="client-status">Status</label>
                <select id="client-status" value={clientForm.status} onChange={(event) => setClientForm({ ...clientForm, status: event.target.value })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="client-notes">Notes</label>
                <textarea id="client-notes" rows="3" maxLength="3000" value={clientForm.notes} onChange={(event) => setClientForm({ ...clientForm, notes: event.target.value })} />
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving..." : editingClientId ? "Save client" : "Add client"}</button>
                {editingClientId && <button className="button button-outline" type="button" onClick={() => { setEditingClientId(""); setClientForm(EMPTY_CLIENT); }}>Cancel</button>}
              </div>
            </form>
          </div>

          <div className="panel">
            <h2>Client list</h2>
            {clients.length === 0 ? <p>No clients added yet.</p> : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead><tr><th>Client</th><th>Contact</th><th>Follow-up</th><th>Status</th><th>Notes</th><th>Action</th></tr></thead>
                  <tbody>
                    {clients.map((client) => (
                      <tr key={client._id}>
                        <td>{client.name}</td>
                        <td>{[client.email, client.phone].filter(Boolean).join(" · ") || "—"}</td>
                        <td>{displayDate(client.followUpAt)}</td>
                        <td><span className="badge">{client.status}</span></td>
                        <td>{client.notes || "—"}</td>
                        <td><button className="button button-outline button-small" type="button" onClick={() => editClient(client)}>Edit</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="panel">
            <h2>{editingMatterId ? "Edit matter" : "Add a matter"}</h2>
            {clients.length === 0 ? <p>Add a client before creating a matter.</p> : (
              <form className="form-grid" onSubmit={handleMatterSubmit}>
                <div className="form-field">
                  <label htmlFor="matter-client">Client</label>
                  <select id="matter-client" value={matterForm.clientId} required onChange={(event) => setMatterForm({ ...matterForm, clientId: event.target.value })}>
                    <option value="">Select a client</option>
                    {clients.map((client) => <option key={client._id} value={client._id}>{client.name}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="matter-title">Matter / case title</label>
                  <input id="matter-title" value={matterForm.title} maxLength="160" required onChange={(event) => setMatterForm({ ...matterForm, title: event.target.value })} />
                </div>
                <div className="form-field">
                  <label htmlFor="matter-number">Case number</label>
                  <input id="matter-number" value={matterForm.caseNumber} maxLength="80" onChange={(event) => setMatterForm({ ...matterForm, caseNumber: event.target.value })} />
                </div>
                <div className="form-field">
                  <label htmlFor="matter-court">Court</label>
                  <input id="matter-court" value={matterForm.court} maxLength="120" onChange={(event) => setMatterForm({ ...matterForm, court: event.target.value })} />
                </div>
                <div className="form-field">
                  <label htmlFor="matter-hearing">Next hearing</label>
                  <input id="matter-hearing" type="date" value={matterForm.nextHearingAt} onChange={(event) => setMatterForm({ ...matterForm, nextHearingAt: event.target.value })} />
                </div>
                <div className="form-field">
                  <label htmlFor="matter-status">Status</label>
                  <select id="matter-status" value={matterForm.status} onChange={(event) => setMatterForm({ ...matterForm, status: event.target.value })}>
                    <option value="active">Active</option><option value="pending">Pending</option><option value="closed">Closed</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="matter-notes">Matter notes</label>
                  <textarea id="matter-notes" rows="3" maxLength="3000" value={matterForm.notes} onChange={(event) => setMatterForm({ ...matterForm, notes: event.target.value })} />
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving..." : editingMatterId ? "Save matter" : "Add matter"}</button>
                  {editingMatterId && <button className="button button-outline" type="button" onClick={() => { setEditingMatterId(""); setMatterForm({ ...EMPTY_MATTER, clientId: clients[0]?._id || "" }); }}>Cancel</button>}
                </div>
              </form>
            )}
          </div>

          <div className="panel">
            <h2>Matters</h2>
            {matters.length === 0 ? <p>No matters added yet.</p> : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead><tr><th>Matter</th><th>Client</th><th>Case number</th><th>Court</th><th>Next hearing</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {matters.map((matter) => (
                      <tr key={matter._id}>
                        <td>{matter.title}</td>
                        <td>{matter.clientId?.name || "—"}</td>
                        <td>{matter.caseNumber || "—"}</td>
                        <td>{matter.court || "—"}</td>
                        <td>{displayDate(matter.nextHearingAt)}</td>
                        <td><span className="badge">{matter.status}</span></td>
                        <td><button className="button button-outline button-small" type="button" onClick={() => editMatter(matter)}>Edit</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
