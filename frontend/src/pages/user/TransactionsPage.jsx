import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { walletService } from "../../services/walletService";
import { paymentService } from "../../services/paymentService";
import { extractErrorMessage } from "../../services/apiClient";
import { formatRupees } from "../../config/pricingConfig";

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : "—";
}

export function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadBillingHistory = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    else setRefreshing(true);
    setError("");
    try {
      const results = await Promise.allSettled([
        walletService.getTransactions(1, 100),
        paymentService.getHistory(),
        paymentService.getInvoices(),
      ]);
      if (results[0].status === "fulfilled") setTransactions(results[0].value.items || []);
      if (results[1].status === "fulfilled") setPurchases(results[1].value || []);
      if (results[2].status === "fulfilled") setInvoices(results[2].value || []);
      const failedRequests = results.filter((result) => result.status === "rejected");
      if (failedRequests.length) {
        setError(extractErrorMessage(failedRequests[0].reason, "Some billing history could not be loaded."));
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Could not load billing history. Please refresh and try again."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBillingHistory();
    const refresh = () => loadBillingHistory(false);
    window.addEventListener("focus", refresh);
    window.addEventListener("jurion:billing-updated", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("jurion:billing-updated", refresh);
    };
  }, [loadBillingHistory]);

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">LEDGER &amp; BILLING</span>
          <h1>Transactions &amp; Invoices</h1>
        </div>
        <button type="button" className="button button-outline button-small" onClick={() => loadBillingHistory(false)} disabled={refreshing}>
          {refreshing ? "Refreshing..." : "Refresh history"}
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error} <button type="button" className="button button-outline button-small" onClick={() => loadBillingHistory()}>Try again</button>
        </div>
      )}

      <div className="panel">
        <h2>Wallet Ledger</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Transaction ID</th><th>Type</th><th>Delta</th><th>Balance After</th><th>Description</th><th>Date</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6">Loading wallet transactions...</td></tr>
              ) : transactions.length ? transactions.map((t) => (
                <tr key={t._id}>
                  <td><code>{t.transactionId}</code></td>
                  <td><span className="badge">{t.type}</span></td>
                  <td className={t.creditsDelta >= 0 ? "text-success" : "text-danger"}>
                    {t.creditsDelta >= 0 ? `+${t.creditsDelta}` : t.creditsDelta}
                  </td>
                  <td>{t.balanceAfter}</td>
                  <td>{t.description}</td>
                  <td>{formatDate(t.createdAt)}</td>
                </tr>
              )) : (
                <tr><td colSpan="6">No wallet transactions yet. Completed credit purchases will appear here.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <h2>Credit Purchase History</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Order ID</th><th>Package</th><th>Amount Paid</th><th>Credits Added</th><th>Status</th><th>Purchased At</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6">Loading purchase history...</td></tr>
              ) : purchases.length ? purchases.map((payment) => (
                <tr key={payment._id}>
                  <td><code>{payment.orderId}</code></td>
                  <td>{payment.packageId?.name || "JURION Credit Pack"}</td>
                  <td>{formatRupees(payment.amountPaise)}</td>
                  <td className="text-success">+{payment.creditsToGrant?.toLocaleString("en-IN")}</td>
                  <td><span className="badge">Paid</span></td>
                  <td>{formatDate(payment.verifiedAt || payment.updatedAt)}</td>
                </tr>
              )) : (
                <tr><td colSpan="6">No completed credit purchases yet. <Link to="/app/wallet">Browse credit packages</Link>.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel">
        <h2>Invoices</h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Invoice #</th><th>Amount</th><th>Issued At</th></tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="3">Loading invoices...</td></tr>
              ) : invoices.length ? invoices.map((inv) => (
                <tr key={inv._id}>
                  <td><strong>{inv.invoiceNumber}</strong></td>
                  <td>{formatRupees(inv.totalPaise)}</td>
                  <td>{formatDate(inv.issuedAt)}</td>
                </tr>
              )) : (
                <tr><td colSpan="3">No invoices available yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
