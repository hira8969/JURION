import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import apiClient from "../services/apiClient";
import { theme } from "../config/theme";

export function OverviewScreen({ user, wallet, onNavigate, onRefreshWallet }) {
  const [history, setHistory] = useState([]);
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => {
    onRefreshWallet();
    apiClient.get("/research/history").then(({ data }) => {
      setHistory(data.data?.history || []);
    }).catch(() => {});
    apiClient.get("/research/saved").then(({ data }) => {
      setSavedCount((data.data?.saved || []).length);
    }).catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <Text style={styles.eyebrowLight}>USER RESEARCH WORKSPACE</Text>
        <Text style={styles.heroTitle}>Welcome back, {user?.name}</Text>
        <Text style={styles.heroSubtitle}>Intelligence Behind Every Legal Decision.</Text>
        <View style={styles.rolePill}>
          <Text style={styles.rolePillText}>{(user?.role || "user").replace(/_/g, " ").toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>AVAILABLE CREDITS</Text>
          <Text style={styles.statValue}>
            {wallet ? Number(wallet.availableCredits || 0).toLocaleString("en-IN") : "0"}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>RESERVED CREDITS</Text>
          <Text style={styles.statValue}>
            {wallet ? Number(wallet.reservedCredits || 0).toLocaleString("en-IN") : "0"}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>SAVED JUDGMENTS</Text>
          <Text style={styles.statValue}>{savedCount}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>RESEARCH ACTIVITY</Text>
          <Text style={styles.statValue}>{history.length}</Text>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Quick Actions</Text>
        <View style={styles.actionGrid}>
          <TouchableOpacity style={styles.actionBtnOutline} onPress={() => onNavigate("search")}>
            <Text style={styles.actionBtnOutlineText}>⌕ Case Law Search</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtnOutline} onPress={() => onNavigate("ai")}>
            <Text style={styles.actionBtnOutlineText}>✳ Ask JURION AI</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtnOutline} onPress={() => onNavigate("saved")}>
            <Text style={styles.actionBtnOutlineText}>▤ Saved &amp; Profile</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtnRed} onPress={() => onNavigate("wallet")}>
            <Text style={styles.actionBtnRedText}>₹ Top Up Credits</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Recent Research Activity</Text>
        {history.length === 0 ? (
          <Text style={styles.emptyText}>No research activity recorded yet.</Text>
        ) : (
          history.slice(0, 6).map((item) => (
            <View key={item._id} style={styles.activityRow}>
              <View style={styles.activityLeft}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.type}</Text>
                </View>
                <Text style={styles.activityQuery} numberOfLines={2}>
                  {item.query}
                </Text>
              </View>
              <Text style={styles.activityCredits}>{item.creditsCharged} cr</Text>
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
  heroCard: {
    backgroundColor: theme.deepNavy,
    borderRadius: 14,
    padding: 20,
    marginBottom: 16,
  },
  eyebrowLight: { color: "#AFC0D8", fontSize: 10, fontWeight: "700", letterSpacing: 1.3 },
  heroTitle: { color: theme.white, fontSize: 22, fontWeight: "700", marginTop: 6 },
  heroSubtitle: { color: "#C4D2E4", fontSize: 12, marginTop: 4 },
  rolePill: {
    alignSelf: "flex-start",
    marginTop: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  rolePillText: { color: theme.white, fontSize: 10, fontWeight: "700" },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: theme.white,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.line,
  },
  statLabel: { color: theme.muted, fontSize: 10, fontWeight: "700", letterSpacing: 0.6 },
  statValue: { color: theme.deepNavy, fontSize: 24, fontWeight: "800", marginTop: 6 },
  panel: {
    backgroundColor: theme.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.line,
    marginBottom: 16,
  },
  panelTitle: { fontSize: 16, fontWeight: "700", color: theme.navy, marginBottom: 12 },
  actionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  actionBtnOutline: {
    width: "48%",
    flexGrow: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#B9C5D5",
    backgroundColor: theme.paper,
    alignItems: "center",
  },
  actionBtnOutlineText: { color: theme.navy, fontSize: 12, fontWeight: "700" },
  actionBtnRed: {
    width: "48%",
    flexGrow: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: theme.red,
    alignItems: "center",
  },
  actionBtnRedText: { color: theme.white, fontSize: 12, fontWeight: "700" },
  emptyText: { color: theme.muted, fontSize: 13 },
  activityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.line,
    gap: 10,
  },
  activityLeft: { flex: 1, gap: 4 },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#EDF2F9",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
  },
  badgeText: { color: theme.navy, fontSize: 10, fontWeight: "700" },
  activityQuery: { color: theme.ink, fontSize: 13 },
  activityCredits: { color: theme.navy, fontSize: 12, fontWeight: "700" },
});

