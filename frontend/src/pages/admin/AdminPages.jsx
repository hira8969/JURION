import { useEffect, useState } from "react";
import { adminService } from "../../services/adminService";
import { formatRupees } from "../../config/pricingConfig";
import { useNotification } from "../../context/NotificationContext";
import { extractErrorMessage } from "../../services/apiClient";

export function AdminDashboardPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    adminService.getDashboard().then(setStats).catch(() => {});
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">ENTERPRISE CONTROL PLANE</span>
          <h1>Super Admin Dashboard</h1>
          <p>Real-time revenue, API/AI expenditure, profitability, and platform operations.</p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-label">Total Users</div><div className="stat-value">{stats?.totalUsers ?? 0}</div></div>
        <div className="stat-card"><div className="stat-label">Institutions</div><div className="stat-value">{stats?.totalInstitutions ?? 0}</div></div>
        <div className="stat-card"><div className="stat-label">Verified Revenue</div><div className="stat-value">{formatRupees(stats?.totalRevenuePaise)}</div></div>
        <div className="stat-card"><div className="stat-label">API + AI Spend</div><div className="stat-value">{formatRupees((stats?.apiExpenditurePaise || 0) + (stats?.aiExpenditurePaise || 0))}</div></div>
        <div className="stat-card"><div className="stat-label">Gross Margin</div><div className="stat-value">{formatRupees(stats?.grossMarginPaise)}</div></div>
        <div className="stat-card"><div className="stat-label">Open Tickets</div><div className="stat-value">{stats?.openTickets ?? 0}</div></div>
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  const { notify } = useNotification();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");

  function load() {
    adminService.getUsers(search).then((d) => setUsers(d.items || [])).catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleStatus(u) {
    const nextStatus = u.status === "active" ? "suspended" : "active";
    await adminService.updateUser(u._id, { status: nextStatus });
    notify(`User ${u.email} marked ${nextStatus}.`);
    load();
  }

  return (
    <div>
      <div className="page-header"><div><span className="eyebrow">ACCESS CONTROL</span><h1>User Management</h1></div></div>
      <div className="panel">
        <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
          <input placeholder="Search by name or email..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ padding: "8px 12px", border: "1px solid #d4dde9", borderRadius: "6px", flex: 1 }} />
          <button type="button" className="button button-primary button-small" onClick={load}>Search</button>
        </div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td><span className="badge">{u.role}</span></td>
                  <td><span className={`badge ${u.status === "active" ? "badge-success" : "badge-danger"}`}>{u.status}</span></td>
                  <td>
                    <button type="button" className="button button-outline button-small" onClick={() => toggleStatus(u)}>
                      {u.status === "active" ? "Suspend" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminPackagesAndTariffsPage({ view = "packages" }) {
  const { notify } = useNotification();
  const [packages, setPackages] = useState([]);
  const [tariffs, setTariffs] = useState([]);

  function load() {
    adminService.getPackages().then(setPackages).catch(() => {});
    adminService.getTariffs().then(setTariffs).catch(() => {});
  }

  useEffect(() => {
    load();
  }, []);

  async function updateTariffCredits(t, newCredits) {
    try {
      await adminService.saveTariff(t.operation, { credits: Number(newCredits), label: t.label });
      notify(`Updated ${t.operation} tariff to ${newCredits} credits.`);
      load();
    } catch (err) {
      notify(extractErrorMessage(err));
    }
  }

  async function updatePackagePrice(pkg, pricePaise, credits) {
    try {
      await adminService.savePackage(pkg._id, { pricePaise: Number(pricePaise), credits: Number(credits) });
      notify(`Updated ${pkg.name} package.`);
      load();
    } catch (err) {
      notify(extractErrorMessage(err));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">COMMERCIAL CONFIGURATION</span>
          <h1>{view === "packages" ? "Credit Packages" : "Credit Tariffs"}</h1>
          <p>Changes persist to MongoDB immediately without modifying source code.</p>
        </div>
      </div>
      {view === "packages" ? (
        <div className="panel">
          <div className="data-table-wrap">
            <table className="data-table">
              <thead><tr><th>Code</th><th>Name</th><th>Price (Paise)</th><th>Credits</th><th>Action</th></tr></thead>
              <tbody>
                {packages.map((pkg) => (
                  <tr key={pkg._id}>
                    <td><code>{pkg.code}</code></td>
                    <td>{pkg.name}</td>
                    <td>{pkg.pricePaise} ({formatRupees(pkg.pricePaise)})</td>
                    <td>{pkg.credits}</td>
                    <td>
                      <button
                        type="button"
                        className="button button-outline button-small"
                        onClick={() => updatePackagePrice(pkg, pkg.pricePaise, pkg.credits + 50)}
                      >
                        +50 Bonus Credits
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="panel">
          <div className="data-table-wrap">
            <table className="data-table">
              <thead><tr><th>Operation</th><th>Label</th><th>Credits</th><th>Adjust</th></tr></thead>
              <tbody>
                {tariffs.map((t) => (
                  <tr key={t.operation}>
                    <td><code>{t.operation}</code></td>
                    <td>{t.label}</td>
                    <td><strong>{t.credits}</strong></td>
                    <td style={{ display: "flex", gap: "8px" }}>
                      <button type="button" className="button button-outline button-small" onClick={() => updateTariffCredits(t, Math.max(1, t.credits - 1))}>-1</button>
                      <button type="button" className="button button-outline button-small" onClick={() => updateTariffCredits(t, t.credits + 1)}>+1</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminSimpleTablePage({ section }) {
  const [rows, setRows] = useState([]);

  useEffect(() => {
    const loaders = {
      institutions: adminService.getInstitutions,
      transactions: adminService.getTransactions,
      payments: adminService.getPayments,
      monitoring: async () => (await adminService.getMonitoring()).apiLogs || [],
      coupons: adminService.getEnquiries,
      "audit-logs": adminService.getAuditLogs,
      settings: adminService.getSettings,
    };
    (loaders[section] || adminService.getAuditLogs)().then(setRows).catch(() => {});
  }, [section]);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">SUPER ADMIN</span>
          <h1 style={{ textTransform: "capitalize" }}>{section.replace(/-/g, " ")}</h1>
        </div>
      </div>
      <div className="panel">
        {rows.length === 0 ? (
          <p className="text-muted">No records found in this section yet.</p>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>ID</th><th>Summary</th><th>Timestamp</th></tr>
              </thead>
              <tbody>
                {rows.slice(0, 50).map((r, i) => (
                  <tr key={r._id || i}>
                    <td><code>{String(r._id || r.transactionId || r.orderId || r.key || i).slice(0, 18)}</code></td>
                    <td>{r.name || r.action || r.description || r.organizationName || r.operation || r.key || JSON.stringify(r).slice(0, 80)}</td>
                    <td>{r.createdAt ? new Date(r.createdAt).toLocaleString() : "—"}</td>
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

