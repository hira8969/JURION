import { useEffect, useState } from "react";
import { walletService } from "../../services/walletService";
import { paymentService } from "../../services/paymentService";
import { formatRupees } from "../../config/pricingConfig";
import { useWallet } from "../../context/WalletContext";
import { useNotification } from "../../context/NotificationContext";
import { extractErrorMessage } from "../../services/apiClient";

export function CreditWalletPage() {
  const { wallet, refreshWallet } = useWallet();
  const { notify } = useNotification();
  const [packages, setPackages] = useState([]);
  const [couponCode, setCouponCode] = useState("");
  const [pendingOrder, setPendingOrder] = useState(null);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    walletService.getPackagesAndTariffs().then((d) => setPackages(d.packages || [])).catch(() => {});
  }, []);

  async function handleBuy(pkg) {
    setBusyId(pkg._id);
    setError("");
    try {
      const orderData = await paymentService.createOrder(pkg._id, couponCode);
      setPendingOrder(orderData);
      notify(`Order ${orderData.payment.orderId} created.`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusyId("");
    }
  }

  async function handleSandboxVerify() {
    if (!pendingOrder) return;
    setError("");
    try {
      const { payment, gateway } = pendingOrder;
      await paymentService.verifyPayment({
        orderId: payment.orderId,
        providerOrderId: gateway.providerOrderId,
        providerPaymentId: `sandbox_pay_${Date.now()}`,
        signature: `sandbox_sig_${gateway.providerOrderId}`,
      });
      setPendingOrder(null);
      await refreshWallet();
      window.dispatchEvent(new Event("jurion:billing-updated"));
      notify("Payment verified and credits added to your wallet.");
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">CREDIT WALLET</span>
          <h1>Credits &amp; Top-ups</h1>
          <p>Credits are reserved atomically before AI/research execution and settled only on success.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Available Credits</div>
          <div className="stat-value">{wallet ? wallet.availableCredits.toLocaleString("en-IN") : 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Reserved Credits</div>
          <div className="stat-value">{wallet ? wallet.reservedCredits.toLocaleString("en-IN") : 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Lifetime Purchased</div>
          <div className="stat-value">{wallet ? wallet.lifetimePurchasedCredits.toLocaleString("en-IN") : 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Lifetime Consumed</div>
          <div className="stat-value">{wallet ? wallet.lifetimeConsumedCredits.toLocaleString("en-IN") : 0}</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {pendingOrder && (
        <div className="panel">
          <h3>Complete Payment Verification ({pendingOrder.payment.orderId})</h3>
          <p>
            Amount: <strong>{formatRupees(pendingOrder.payment.amountPaise)}</strong> · Credits:{" "}
            <strong>{pendingOrder.payment.creditsToGrant.toLocaleString("en-IN")}</strong> · Provider:{" "}
            <span className="badge">{pendingOrder.gateway.provider}</span>
          </p>
          {pendingOrder.gateway.provider === "sandbox" ? (
            <button type="button" className="button button-primary" onClick={handleSandboxVerify}>
              Verify Sandbox Payment (Server-Signed)
            </button>
          ) : (
            <p className="text-muted">Complete checkout via Razorpay modal and webhook verification.</p>
          )}
        </div>
      )}

      <div className="panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
          <h2 style={{ margin: 0 }}>Credit Packages</h2>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <input
              placeholder="Coupon code (optional)"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              style={{ padding: "8px 12px", border: "1px solid #d4dde9", borderRadius: "6px" }}
            />
          </div>
        </div>
        <div className="package-grid">
          {packages.map((pkg) => (
            <article className={`package-card${pkg.popular ? " package-popular" : ""}`} key={pkg._id || pkg.code}>
              {pkg.popular && <span className="popular-tag">POPULAR</span>}
              <span className="package-name">{pkg.name}</span>
              <strong className="package-price">{formatRupees(pkg.pricePaise)}</strong>
              <span className="package-credits">{pkg.credits.toLocaleString("en-IN")} credits</span>
              <span className="package-divider" />
              <button
                type="button"
                className="button button-primary button-small"
                disabled={busyId === pkg._id}
                onClick={() => handleBuy(pkg)}
              >
                {busyId === pkg._id ? "Creating..." : "Buy Pack"}
              </button>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

