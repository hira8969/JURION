import { useState } from "react";
import { Image, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { AuthScreen } from "./src/screens/AuthScreen";
import { OverviewScreen } from "./src/screens/OverviewScreen";
import { SearchScreen } from "./src/screens/SearchScreen";
import { AiScreen } from "./src/screens/AiScreen";
import { WalletScreen } from "./src/screens/WalletScreen";
import { SavedAndProfileScreen } from "./src/screens/SavedAndProfileScreen";
import apiClient, { saveTokens } from "./src/services/apiClient";
import { theme } from "./src/config/theme";

const TABS = [
  ["overview", "◫", "Home"],
  ["search", "⌕", "Search"],
  ["ai", "✳", "JURION AI"],
  ["wallet", "₹", "Wallet"],
  ["saved", "☰", "More"],
];

export default function App() {
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [tab, setTab] = useState("overview");

  async function refreshWallet() {
    try {
      const { data } = await apiClient.get("/wallet");
      setWallet(data.data?.wallet || null);
    } catch {
      // Keep existing balance on transient failure
    }
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.root}>
        <AuthScreen
          onAuthenticated={(loggedInUser) => {
            setUser(loggedInUser);
            setTab("overview");
          }}
        />
      </SafeAreaView>
    );
  }

  async function handleLogout() {
    await saveTokens(null);
    setUser(null);
    setWallet(null);
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.topbar}>
        <Image source={require("./assets/logo.png")} style={styles.logo} resizeMode="contain" />
        <TouchableOpacity style={styles.creditPill} onPress={() => setTab("wallet")}>
          <Text style={styles.creditPillText}>
            Credits: {wallet ? Number(wallet.availableCredits || 0).toLocaleString("en-IN") : "—"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        {tab === "overview" && (
          <OverviewScreen
            user={user}
            wallet={wallet}
            onNavigate={setTab}
            onRefreshWallet={refreshWallet}
          />
        )}
        {tab === "search" && <SearchScreen onRefreshWallet={refreshWallet} />}
        {tab === "ai" && <AiScreen onRefreshWallet={refreshWallet} />}
        {tab === "wallet" && <WalletScreen wallet={wallet} onRefreshWallet={refreshWallet} />}
        {tab === "saved" && <SavedAndProfileScreen user={user} onLogout={handleLogout} />}
      </View>

      <View style={styles.tabBar}>
        {TABS.map(([key, icon, label]) => {
          const active = tab === key;
          return (
            <TouchableOpacity key={key} style={styles.tabItem} onPress={() => setTab(key)}>
              {active ? <View style={styles.activeIndicator} /> : null}
              <Text style={[styles.tabIcon, active && styles.tabTextActive]}>{icon}</Text>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.paper },
  topbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: theme.white,
    borderBottomWidth: 1,
    borderColor: theme.line,
  },
  logo: { width: 118, height: 30 },
  creditPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#D5E0EF",
    backgroundColor: "#F3F7FD",
  },
  creditPillText: { color: theme.navy, fontSize: 12, fontWeight: "700" },
  body: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    backgroundColor: theme.white,
    borderTopWidth: 1,
    borderColor: theme.line,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 9,
    alignItems: "center",
    position: "relative",
  },
  activeIndicator: {
    position: "absolute",
    top: 0,
    left: "20%",
    right: "20%",
    height: 3,
    backgroundColor: theme.red,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  tabIcon: { fontSize: 15, color: theme.muted, marginBottom: 2 },
  tabText: { color: theme.muted, fontSize: 10, fontWeight: "600" },
  tabTextActive: { color: theme.navy, fontWeight: "800" },
});
