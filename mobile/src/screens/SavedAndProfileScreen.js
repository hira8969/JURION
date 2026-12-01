import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import apiClient from "../services/apiClient";
import { theme } from "../config/theme";

export function SavedAndProfileScreen({ user, onLogout }) {
  const [saved, setSaved] = useState([]);

  function loadSaved() {
    apiClient.get("/research/saved").then(({ data }) => {
      setSaved(data.data?.saved || []);
    }).catch(() => {});
  }

  useEffect(() => {
    loadSaved();
  }, []);

  async function handleRemove(id) {
    await apiClient.delete(`/research/saved/${id}`);
    loadSaved();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <Text style={styles.eyebrow}>WORKSPACE &amp; ACCOUNT</Text>
        <Text style={styles.heading}>Saved Cases &amp; Profile</Text>
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Account Profile</Text>
        <Text style={styles.infoRow}>Name: <Text style={styles.infoVal}>{user?.name}</Text></Text>
        <Text style={styles.infoRow}>Email: <Text style={styles.infoVal}>{user?.email}</Text></Text>
        <Text style={styles.infoRow}>
          Role: <Text style={styles.infoVal}>{(user?.role || "").replace(/_/g, " ")}</Text>
        </Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutBtnText}>Sign Out of JURION</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Saved Judgments ({saved.length})</Text>
        {saved.length === 0 ? (
          <Text style={styles.emptyText}>No saved judgments yet. Save cases from Legal Search.</Text>
        ) : (
          saved.map((item) => (
            <View key={item._id} style={styles.savedRow}>
              <View style={styles.savedInfo}>
                <Text style={styles.savedTitle}>{item.title}</Text>
                {item.court ? <Text style={styles.savedMeta}>{item.court}</Text> : null}
              </View>
              <TouchableOpacity style={styles.removeBtn} onPress={() => handleRemove(item._id)}>
                <Text style={styles.removeBtnText}>Remove</Text>
              </TouchableOpacity>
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
  panel: {
    backgroundColor: theme.white,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.line,
    marginBottom: 16,
  },
  panelTitle: { fontSize: 16, fontWeight: "700", color: theme.navy, marginBottom: 10 },
  infoRow: { fontSize: 13, color: theme.muted, marginBottom: 6 },
  infoVal: { color: theme.ink, fontWeight: "700" },
  logoutBtn: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: theme.red,
    paddingVertical: 11,
    borderRadius: 8,
    alignItems: "center",
  },
  logoutBtnText: { color: theme.red, fontWeight: "700", fontSize: 13 },
  emptyText: { color: theme.muted, fontSize: 13 },
  savedRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.line,
    gap: 10,
  },
  savedInfo: { flex: 1 },
  savedTitle: { color: theme.navy, fontWeight: "700", fontSize: 13 },
  savedMeta: { color: theme.muted, fontSize: 11, marginTop: 2 },
  removeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#D4DDE9",
  },
  removeBtnText: { color: theme.ink, fontSize: 11, fontWeight: "600" },
});

