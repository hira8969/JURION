import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import apiClient from "../services/apiClient";
import { theme } from "../config/theme";

export function WalletScreen({ wallet, onRefreshWallet }) {
  const [transactions, setTransactions] = useState([]);
  const [packages, setPackages] = useState([]);
  const [pendingOrder, setPendingOrder] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");

  function loadData() {
    onRefreshWallet?.();
    apiClient.get("/wallet").then(({ data }) => {
      setTransactions(data.data?.recentTransactions || []);
    }).catch(() => {});
    apiClient.get("/wallet/packages").then(({ data }) => {
      setPackages(data.data?.packages || []);
    }).catch(() => {});
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleBuyPack(pkg) {
    setStatusMsg("");
    try {
      const { data } = await apiClient.post("/payments/create-order", { packageId: pkg._id });
      setPendingOrder(data.data);
    } catch (err) {
      setStatusMsg(err?.response?.data?.error?.message || "Could not create order.");
    }
  }

  async function handleVerifySandbox() {
    if (!pendingOrder) return;
    try {
      const { payment, gateway } = pendingOrder;
      await apiClient.post("/payments/verify", {
        orderId: payment.orderId,
        providerOrderId: gateway.providerOrderId,
        providerPaymentId: `sandbox_pay_${Date.now()}`,
        signature: `sandbox_sig_${gateway.providerOrderId}`,
      });
      setPendingOrder(null);
      setStatusMsg("Payment verified and credits added.");
      loadData();
    } catch (err) {
      setStatusMsg(err?.response?.data?.error?.message || "Verification failed.");
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <Text style={styles.eyebrow}>CREDIT WALLET &amp; LEDGER</Text>
        <Text style={styles.heading}>Credits &amp; Top-ups</Text>
      </View>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>AVAILABLE CREDITS</Text>
        <Text style={styles.balanceValue}>
          {wallet ? Number(wallet.availableCredits || 0).toLocaleString("en-IN") : "0"}
        </Text>
        <Text style={styles.balanceSub}>
          Reserved: {wallet ? wallet.reservedCredits : 0} · Lifetime Purchased:{" "}
          {wallet ? wallet.lifetimePurchasedCredits : 0}
        </Text>
      </View>

      {statusMsg ? (
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>{statusMsg}</Text>
        </View>
      ) : null}

      {pendingOrder ? (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Verify Order {pendingOrder.payment.orderId}</Text>
          <Text style={styles.metaText}>
            Amount: ₹{Math.round(pendingOrder.payment.amountPaise / 100)} · Credits:{" "}
            {pendingOrder.payment.creditsToGrant}
          </Text>
          {pendingOrder.gateway.provider === "sandbox" ? (
            <TouchableOpacity style={styles.buyBtn} onPress={handleVerifySandbox}>
              <Text style={styles.buyBtnText}>Verify Sandbox Payment</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Credit Packages</Text>
      <View style={styles.packGrid}>
        {packages.map((pkg) => (
          <View key={pkg._id} style={[styles.packCard, pkg.popular && styles.packPopular]}>
            {pkg.popular ? <Text style={styles.popularTag}>POPULAR</Text> : null}
            <Text style={styles.packName}>{pkg.name}</Text>
            <Text style={styles.packPrice}>₹{Math.round(pkg.pricePaise / 100)}</Text>
            <Text style={styles.packCredits}>{pkg.credits.toLocaleString("en-IN")} credits</Text>
            <TouchableOpacity style={styles.buyBtn} onPress={() => handleBuyPack(pkg)}>
              <Text style={styles.buyBtnText}>Buy Pack</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Recent Transactions</Text>
        {transactions.length === 0 ? (
          <Text style={styles.metaText}>No wallet transactions yet.</Text>
        ) : (
          transactions.map((t) => (
            <View key={t._id} style={styles.txRow}>
              <View style={styles.txLeft}>
                <Text style={styles.txTitle}>{t.description}</Text>
                <Text style={styles.txMeta}>{t.type} · Bal: {t.balanceAfter}</Text>
              </View>
              <Text style={[styles.txDelta, t.creditsDelta < 0 && styles.txNegative]}>
                {t.creditsDelta >= 0 ? `+${t.creditsDelta}` : t.creditsDelta}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.paper },
  content: { padding: 16, paddingBottom: 28 },
  headerBlock: { marginBottom: 14 },
  eyebrow: { color: "#53647E", fontSize: 10, fontWeight: "700", letterSpacing: 1.2 },
  heading: { fontSize: 22, fontWeight: "700", color: theme.deepNavy, marginTop: 4 },
  balanceCard: { backgroundColor: theme.deepNavy, padding: 20, borderRadius: 14, marginBottom: 16 },
  balanceLabel: { color: "#AFC0D8", fontSize: 10, fontWeight: "700", letterSpacing: 1.1 },
  balanceValue: { color: theme.white, fontSize: 34, fontWeight: "800", marginTop: 4 },
  balanceSub: { color: "#C5D3E6", fontSize: 12, marginTop: 6 },
  infoBox: {
    backgroundColor: "#EFF5FC",
    borderColor: "#CFE0F5",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  infoText: { color: theme.navy, fontSize: 12, fontWeight: "600" },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: theme.navy, marginBottom: 10 },
  packGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 16 },
  packCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: theme.white,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.line,
  },
  packPopular: { borderColor: theme.navy, borderWidth: 1.5 },
  popularTag: {
    alignSelf: "flex-start",
    backgroundColor: theme.red,
    color: theme.white,
    fontSize: 9,
    fontWeight: "800",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 6,
  },
  packName: { fontSize: 12, color: theme.muted, fontWeight: "700" },
  packPrice: { fontSize: 22, color: theme.navy, fontWeight: "800", marginTop: 4 },
  packCredits: { fontSize: 12, color: "#5E6F87", marginBottom: 10 },
  buyBtn: { backgroundColor: theme.navy, paddingVertical: 9, borderRadius: 6, alignItems: "center" },
  buyBtnText: { color: theme.white, fontSize: 12, fontWeight: "700" },
  panel: {
    backgroundColor: theme.white,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.line,
    marginBottom: 16,
  },
  panelTitle: { fontSize: 16, fontWeight: "700", color: theme.navy, marginBottom: 10 },
  metaText: { color: theme.muted, fontSize: 12, marginBottom: 10 },
  txRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.line,
  },
  txLeft: { flex: 1, marginRight: 8 },
  txTitle: { fontSize: 13, color: theme.ink, fontWeight: "600" },
  txMeta: { fontSize: 11, color: theme.muted, marginTop: 2 },
  txDelta: { fontWeight: "800", color: "#1F6F4A", fontSize: 14 },
  txNegative: { color: theme.red },
});
