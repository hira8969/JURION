import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { institutionService } from "../../services/institutionService";
import { useNotification } from "../../context/NotificationContext";
import { extractErrorMessage } from "../../services/apiClient";

export function InstitutionDashboardPage() {
  const { user, refreshUser } = useAuth();
  const { notify } = useNotification();
  const [details, setDetails] = useState(null);
  const [form, setForm] = useState({ name: "", productType: "JURION_TEAMS", billingEmail: user?.email || "", gstin: "" });

  useEffect(() => {
    if (user?.institutionId) {
      const id = typeof user.institutionId === "object" ? user.institutionId._id : user.institutionId;
      institutionService.getInstitution(id).then(setDetails).catch(() => {});
    }
  }, [user]);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await institutionService.createInstitution(form);
      await refreshUser();
      notify("Institutional organisation registered.");
    } catch (err) {
      notify(extractErrorMessage(err));
    }
  }

  if (!user?.institutionId) {
    return (
      <div>
        <div className="page-header">
          <div>
            <span className="eyebrow">JURION TEAMS · CAMPUS · ENTERPRISE</span>
            <h1>Register Your Organisation</h1>
            <p>Create a tenant-isolated institutional workspace with a shared credit wallet.</p>
          </div>
        </div>
        <div className="panel" style={{ maxWidth: "600px" }}>
          <form className="form-grid" onSubmit={handleCreate}>
            <div className="form-field">
              <label htmlFor="inst-name">Organisation / University Name</label>
              <input id="inst-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-field">
              <label htmlFor="inst-type">Product Plan</label>
              <select id="inst-type" value={form.productType} onChange={(e) => setForm({ ...form, productType: e.target.value })}>
                <option value="JURION_TEAMS">JURION TEAMS (Law Firms)</option>
                <option value="JURION_CAMPUS">JURION CAMPUS (Universities)</option>
                <option value="JURION_ENTERPRISE">JURION ENTERPRISE (Corporate Legal)</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="inst-email">Billing Email</label>
              <input id="inst-email" type="email" required value={form.billingEmail} onChange={(e) => setForm({ ...form, billingEmail: e.target.value })} />
            </div>
            <div className="form-field">
              <label htmlFor="inst-gstin">GSTIN (Optional)</label>
              <input id="inst-gstin" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} />
            </div>
            <button type="submit" className="button button-primary">Create Institutional Workspace</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">{details?.institution?.productType || "INSTITUTIONAL PORTAL"}</span>
          <h1>{details?.institution?.name || "Organisation Overview"}</h1>
          <p>Tenant-isolated workspace for members, departments, and shared credits.</p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Shared Wallet Balance</div>
          <div className="stat-value">{details?.wallet?.availableCredits?.toLocaleString("en-IN") ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Members</div>
          <div className="stat-value">{details?.memberCount ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Departments</div>
          <div className="stat-value">{details?.departmentCount ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Seat Limit</div>
          <div className="stat-value">{details?.institution?.seatLimit ?? 25}</div>
        </div>
      </div>
    </div>
  );
}

export function InstitutionMembersPage() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const instId = typeof user?.institutionId === "object" ? user.institutionId._id : user?.institutionId;
  const [members, setMembers] = useState([]);
  const [invite, setInvite] = useState({ email: "", role: "organization_member", allocatedCreditsLimit: 500 });
  const [createdToken, setCreatedToken] = useState("");

  function load() {
    if (instId) institutionService.getMembers(instId).then(setMembers).catch(() => {});
  }

  useEffect(() => {
    load();
  }, [instId]);

  async function handleInvite(e) {
    e.preventDefault();
    try {
      const res = await institutionService.inviteMember(instId, invite);
      setCreatedToken(res.inviteToken);
      setInvite({ email: "", role: "organization_member", allocatedCreditsLimit: 500 });
      notify("Invitation created.");
    } catch (err) {
      notify(extractErrorMessage(err));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div><span className="eyebrow">TEAM ACCESS</span><h1>Members &amp; Invitations</h1></div>
      </div>
      {instId && (
        <div className="panel" style={{ maxWidth: "660px" }}>
          <h3>Invite Member</h3>
          {createdToken && <div className="alert alert-success">Invitation token: <code>{createdToken}</code></div>}
          <form className="form-grid" onSubmit={handleInvite}>
            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="inv-email">Member Email</label>
                <input id="inv-email" type="email" required value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
              </div>
              <div className="form-field">
                <label htmlFor="inv-role">Role</label>
                <select id="inv-role" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}>
                  <option value="organization_member">Organisation Member</option>
                  <option value="faculty">Faculty</option>
                  <option value="student">Student</option>
                  <option value="institution_owner">Institution Owner</option>
                </select>
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="inv-limit">Credit Allocation Limit (0 = unlimited from shared wallet)</label>
              <input id="inv-limit" type="number" min="0" value={invite.allocatedCreditsLimit} onChange={(e) => setInvite({ ...invite, allocatedCreditsLimit: Number(e.target.value) })} />
            </div>
            <button type="submit" className="button button-primary">Send Invitation</button>
          </form>
        </div>
      )}
      <div className="panel">
        <h3>Active Members</h3>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Allocated Limit</th><th>Used</th></tr></thead>
            <tbody>
              {members.map((m) => (
                <tr key={m._id}>
                  <td>{m.name}</td>
                  <td>{m.email}</td>
                  <td><span className="badge">{m.role}</span></td>
                  <td>{m.allocatedCreditsLimit || "Shared"}</td>
                  <td>{m.allocatedCreditsUsed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function InstitutionDepartmentsPage() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const instId = typeof user?.institutionId === "object" ? user.institutionId._id : user?.institutionId;
  const [departments, setDepartments] = useState([]);
  const [name, setName] = useState("");
  const [budget, setBudget] = useState(0);

  function load() {
    if (instId) institutionService.getDepartments(instId).then(setDepartments).catch(() => {});
  }

  useEffect(() => {
    load();
  }, [instId]);

  async function handleCreate(e) {
    e.preventDefault();
    await institutionService.createDepartment(instId, { name, monthlyCreditBudget: Number(budget) });
    setName("");
    setBudget(0);
    notify("Department created.");
    load();
  }

  return (
    <div>
      <div className="page-header"><div><span className="eyebrow">STRUCTURE</span><h1>Departments</h1></div></div>
      {instId && (
        <div className="panel" style={{ maxWidth: "560px" }}>
          <form className="form-grid" onSubmit={handleCreate}>
            <div className="form-field">
              <label htmlFor="dept-name">Department Name</label>
              <input id="dept-name" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="form-field">
              <label htmlFor="dept-budget">Monthly Credit Budget</label>
              <input id="dept-budget" type="number" min="0" value={budget} onChange={(e) => setBudget(e.target.value)} />
            </div>
            <button type="submit" className="button button-primary">Add Department</button>
          </form>
        </div>
      )}
      <div className="panel">
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>Department</th><th>Monthly Credit Budget</th></tr></thead>
            <tbody>
              {departments.map((d) => (
                <tr key={d._id}><td><strong>{d.name}</strong></td><td>{d.monthlyCreditBudget}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function InstitutionAnalyticsPage() {
  const { user } = useAuth();
  const instId = typeof user?.institutionId === "object" ? user.institutionId._id : user?.institutionId;
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    if (instId) institutionService.getAnalytics(instId).then(setAnalytics).catch(() => {});
  }, [instId]);

  return (
    <div>
      <div className="page-header"><div><span className="eyebrow">USAGE &amp; BILLING</span><h1>Institutional Analytics</h1></div></div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Research Queries</div>
          <div className="stat-value">{analytics?.totalResearch ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Institutional Invoices</div>
          <div className="stat-value">{analytics?.invoices?.length ?? 0}</div>
        </div>
      </div>
      <div className="panel">
        <h3>Recent Organisation Activity</h3>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>Type</th><th>Query</th><th>Credits</th><th>Date</th></tr></thead>
            <tbody>
              {(analytics?.recentActivity || []).map((a) => (
                <tr key={a._id}>
                  <td><span className="badge">{a.type}</span></td>
                  <td>{a.query}</td>
                  <td>{a.creditsCharged}</td>
                  <td>{new Date(a.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

