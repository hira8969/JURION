import { useState } from "react";
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import apiClient from "../services/apiClient";
import { theme } from "../config/theme";

const SUGGESTIONS = ["Article 21", "Section 482 CrPC", "Basic structure doctrine", "Bail"];

export function SearchScreen({ onRefreshWallet }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [savedIds, setSavedIds] = useState({});

  async function handleSearch(customQuery) {
    const target = (customQuery ?? query).trim();
    if (!target) {
      setError("Enter a legal research query to search.");
      return;
    }
    setBusy(true);
    setError("");
    setResults([]);
    try {
      const { data } = await apiClient.post("/research/search", { query: target, page: 0 });
      setResults(data.data?.docs || []);
      onRefreshWallet?.();
      if (!(data.data?.docs || []).length) {
        setError("No matching documents were returned for this search.");
      }
    } catch (err) {
      setError(err?.response?.data?.error?.message || "Legal search is currently unavailable.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(doc) {
    try {
      await apiClient.post("/research/saved", {
        documentId: String(doc.tid),
        title: doc.title,
        court: doc.court || "",
        citation: doc.citation || "",
        sourceUrl: doc.sourceUrl || "",
      });
      setSavedIds((prev) => ({ ...prev, [doc.tid]: true }));
    } catch {
      // Ignore duplicate save errors
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <Text style={styles.eyebrow}>INDIAN KANOON CONNECTOR</Text>
        <Text style={styles.heading}>Legal Case Law Search</Text>
        <Text style={styles.subheading}>
          Search judgments by citation, case name, court, or constitutional provision.
        </Text>
      </View>

      <View style={styles.panel}>
        <View style={styles.searchRow}>
          <TextInput
            style={styles.searchInput}
            placeholder="Enter case, citation, or Article..."
            placeholderTextColor="#97A2B3"
            value={query}
            onChangeText={setQuery}
          />
          <TouchableOpacity style={styles.searchBtn} onPress={() => handleSearch()} disabled={busy}>
            {busy ? (
              <ActivityIndicator color={theme.white} size="small" />
            ) : (
              <Text style={styles.searchBtnText}>Search</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.chipRow}>
          <Text style={styles.chipLabel}>Try:</Text>
          {SUGGESTIONS.map((item) => (
            <TouchableOpacity
              key={item}
              style={styles.chip}
              onPress={() => {
                setQuery(item);
                setError("");
              }}
            >
              <Text style={styles.chipText}>{item}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {results.map((doc, i) => (
        <View key={doc.tid || i} style={styles.resultCard}>
          <Text style={styles.cardTitle}>{doc.title}</Text>
          {doc.court ? <Text style={styles.cardMeta}>{doc.court}</Text> : null}
          {doc.headline ? <Text style={styles.cardBody}>{doc.headline}</Text> : null}
          <View style={styles.cardActions}>
            {doc.tid ? (
              <TouchableOpacity style={styles.smallBtn} onPress={() => handleSave(doc)}>
                <Text style={styles.smallBtnText}>
                  {savedIds[doc.tid] ? "✓ Saved" : "Save Case"}
                </Text>
              </TouchableOpacity>
            ) : null}
            {doc.sourceUrl ? (
              <TouchableOpacity
                style={styles.smallBtnOutline}
                onPress={() => Linking.openURL(doc.sourceUrl)}
              >
                <Text style={styles.smallBtnOutlineText}>Original Source ↗</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.paper },
  content: { padding: 16, paddingBottom: 28 },
  headerBlock: { marginBottom: 14 },
  eyebrow: { color: "#53647E", fontSize: 10, fontWeight: "700", letterSpacing: 1.2 },
  heading: { fontSize: 22, fontWeight: "700", color: theme.deepNavy, marginTop: 4 },
  subheading: { fontSize: 12, color: theme.muted, marginTop: 4 },
  panel: {
    backgroundColor: theme.white,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.line,
    marginBottom: 14,
  },
  searchRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  searchInput: {
    flex: 1,
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: "#DCE3ED",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: theme.ink,
  },
  searchBtn: {
    backgroundColor: theme.red,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 8,
    minWidth: 78,
    alignItems: "center",
  },
  searchBtnText: { color: theme.white, fontWeight: "700", fontSize: 13 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 12 },
  chipLabel: { fontSize: 11, color: theme.muted, marginRight: 2 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E4EAF2",
    backgroundColor: "#F7F9FC",
  },
  chipText: { fontSize: 11, color: "#52647E", fontWeight: "600" },
  errorBox: {
    backgroundColor: "#FDEBEC",
    borderColor: "#F6C9CD",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { color: "#8B131D", fontSize: 12, fontWeight: "600" },
  resultCard: {
    backgroundColor: theme.white,
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.line,
    marginBottom: 10,
  },
  cardTitle: { fontWeight: "700", color: theme.navy, fontSize: 14, marginBottom: 4 },
  cardMeta: { fontSize: 11, color: theme.muted, marginBottom: 6, fontWeight: "600" },
  cardBody: { fontSize: 13, color: theme.ink, lineHeight: 19 },
  cardActions: { flexDirection: "row", gap: 10, marginTop: 12 },
  smallBtn: {
    backgroundColor: theme.navy,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
  },
  smallBtnText: { color: theme.white, fontSize: 11, fontWeight: "700" },
  smallBtnOutline: {
    borderWidth: 1,
    borderColor: "#B9C5D5",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
  },
  smallBtnOutlineText: { color: theme.navy, fontSize: 11, fontWeight: "700" },
});
