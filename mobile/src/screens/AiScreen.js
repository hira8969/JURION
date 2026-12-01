import { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import apiClient from "../services/apiClient";
import { theme } from "../config/theme";

const MODES = [
  { key: "ask", label: "JURION AI" },
  { key: "judgment_analysis", label: "Judgment Analysis" },
  { key: "citation_research", label: "Citations" },
];

export function AiScreen({ onRefreshWallet }) {
  const [mode, setMode] = useState("ask");
  const [query, setQuery] = useState("");
  const [documentText, setDocumentText] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleAsk() {
    if (!query.trim()) {
      setError("Enter a legal research question first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { data } = await apiClient.post("/ai/ask", {
        mode,
        query: query.trim(),
        documentText: documentText.trim(),
      });
      setResult(data.data);
      onRefreshWallet?.();
    } catch (err) {
      setError(err?.response?.data?.error?.message || "AI request failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerBlock}>
        <Text style={styles.eyebrow}>RAG-POWERED LEGAL INTELLIGENCE</Text>
        <Text style={styles.heading}>JURION AI Assistant</Text>
        <Text style={styles.subheading}>
          Source-grounded legal research. Credits are reserved before execution and released on failure.
        </Text>
      </View>

      <View style={styles.modeRow}>
        {MODES.map((m) => (
          <TouchableOpacity
            key={m.key}
            style={[styles.modeChip, mode === m.key && styles.modeChipActive]}
            onPress={() => setMode(m.key)}
          >
            <Text style={[styles.modeText, mode === m.key && styles.modeTextActive]}>
              {m.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.panel}>
        <Text style={styles.label}>Legal Question / Research Prompt</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          multiline
          placeholder="e.g., Explain proportionality under Article 21..."
          placeholderTextColor="#97A2B3"
          value={query}
          onChangeText={setQuery}
        />

        <Text style={styles.label}>Optional Reference / Judgment Text</Text>
        <TextInput
          style={[styles.input, styles.textAreaSmall]}
          multiline
          placeholder="Paste excerpt to ground the AI answer..."
          placeholderTextColor="#97A2B3"
          value={documentText}
          onChangeText={setDocumentText}
        />

        <TouchableOpacity style={styles.button} onPress={handleAsk} disabled={busy}>
          {busy ? (
            <ActivityIndicator color={theme.white} size="small" />
          ) : (
            <Text style={styles.buttonText}>Run JURION AI</Text>
          )}
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {result ? (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>AI Research Output</Text>
          {result.uncertaintyNote ? (
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>{result.uncertaintyNote}</Text>
            </View>
          ) : null}
          <Text style={styles.answerBody}>{result.answer}</Text>
        </View>
      ) : null}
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
  modeRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  modeChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.white,
    alignItems: "center",
  },
  modeChipActive: { backgroundColor: theme.navy, borderColor: theme.navy },
  modeText: { fontSize: 11, fontWeight: "700", color: theme.ink },
  modeTextActive: { color: theme.white },
  panel: {
    backgroundColor: theme.white,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.line,
    marginBottom: 14,
  },
  panelTitle: { fontSize: 16, fontWeight: "700", color: theme.navy, marginBottom: 10 },
  label: { fontSize: 12, fontWeight: "700", color: theme.ink, marginBottom: 6 },
  input: {
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: "#D4DDE9",
    borderRadius: 8,
    padding: 12,
    fontSize: 13,
    color: theme.ink,
    marginBottom: 12,
    textAlignVertical: "top",
  },
  textArea: { minHeight: 88 },
  textAreaSmall: { minHeight: 68 },
  button: {
    backgroundColor: theme.navy,
    paddingVertical: 13,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonText: { color: theme.white, fontWeight: "700", fontSize: 13 },
  errorBox: {
    backgroundColor: "#FDEBEC",
    borderColor: "#F6C9CD",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { color: "#8B131D", fontSize: 12, fontWeight: "600" },
  infoBox: {
    backgroundColor: "#EFF5FC",
    borderColor: "#CFE0F5",
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  infoText: { color: theme.navy, fontSize: 12 },
  answerBody: { fontSize: 13, lineHeight: 20, color: theme.ink },
});
