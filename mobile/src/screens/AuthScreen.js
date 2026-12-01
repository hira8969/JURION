import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import apiClient, { saveTokens } from "../services/apiClient";
import { theme } from "../config/theme";

const ACCOUNT_ROLES = [
  { value: "individual_user", label: "Individual" },
  { value: "advocate", label: "Advocate" },
  { value: "law_student", label: "Law Student" },
];

export function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("individual_user");
  const [barCouncilId, setBarCouncilId] = useState("");
  const [universityName, setUniversityName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isRegister = mode === "register";

  async function handleSubmit() {
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }
    if (isRegister && name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const payload = isRegister
        ? {
            name: name.trim(),
            email: email.trim(),
            password,
            role,
            barCouncilId: barCouncilId.trim(),
            universityName: universityName.trim(),
          }
        : { email: email.trim(), password };

      const { data } = await apiClient.post(endpoint, payload);
      await saveTokens({
        accessToken: data.data.accessToken,
        refreshToken: data.data.refreshToken,
      });
      onAuthenticated(data.data.user);
    } catch (err) {
      if (!err?.response) {
        setError(
          `Cannot reach server (${apiClient.defaults.baseURL}). Make sure backend is running on port 5000.`
        );
      } else {
        setError(err.response.data?.error?.message || "Invalid email or password.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <ImageBackground
          source={require("../../assets/supreme-court-india.png")}
          style={styles.heroBanner}
          imageStyle={styles.heroBannerImage}
          resizeMode="cover"
        >
          <View style={styles.heroTopTint}>
            <Image
              source={require("../../assets/logo-inverse.png")}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
          <View style={styles.heroBottomBar}>
            <Text style={styles.locationTag}>SUPREME COURT OF INDIA · NEW DELHI</Text>
            <Text style={styles.tagline}>Intelligence Behind Every Legal Decision.</Text>
          </View>
        </ImageBackground>

        <View style={styles.card}>
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tabBtn, !isRegister && styles.tabBtnActive]}
              onPress={() => {
                setMode("login");
                setError("");
              }}
            >
              <Text style={[styles.tabText, !isRegister && styles.tabTextActive]}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, isRegister && styles.tabBtnActive]}
              onPress={() => {
                setMode("register");
                setError("");
              }}
            >
              <Text style={[styles.tabText, isRegister && styles.tabTextActive]}>Create Account</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.cardTitle}>
            {isRegister ? "Create your account" : "Welcome back"}
          </Text>
          <Text style={styles.cardSubtitle}>
            {isRegister
              ? "Start with pay-as-you-go legal research credits."
              : "Sign in to access your workspace and credit wallet."}
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {isRegister && (
            <>
              <Text style={styles.label}>Account Type</Text>
              <View style={styles.roleRow}>
                {ACCOUNT_ROLES.map((item) => (
                  <TouchableOpacity
                    key={item.value}
                    style={[styles.roleChip, role === item.value && styles.roleChipActive]}
                    onPress={() => setRole(item.value)}
                  >
                    <Text
                      style={[
                        styles.roleChipText,
                        role === item.value && styles.roleChipTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Adv. Priya Sharma"
                placeholderTextColor="#97A2B3"
                value={name}
                onChangeText={setName}
              />
            </>
          )}

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="name@chambers.in"
            placeholderTextColor="#97A2B3"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />

          {isRegister && role === "advocate" && (
            <>
              <Text style={styles.label}>Bar Council ID (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., D/1234/2020"
                placeholderTextColor="#97A2B3"
                value={barCouncilId}
                onChangeText={setBarCouncilId}
              />
            </>
          )}

          {isRegister && role === "law_student" && (
            <>
              <Text style={styles.label}>University / Law College (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., National Law University"
                placeholderTextColor="#97A2B3"
                value={universityName}
                onChangeText={setUniversityName}
              />
            </>
          )}

          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordWrap}>
            <TextInput
              style={[styles.input, styles.passwordInput]}
              placeholder={isRegister ? "Minimum 8 characters" : "Enter your password"}
              placeholderTextColor="#97A2B3"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity
              style={styles.showBtn}
              onPress={() => setShowPassword((prev) => !prev)}
            >
              <Text style={styles.showBtnText}>{showPassword ? "Hide" : "Show"}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.submitBtn,
              isRegister ? styles.submitBtnRed : styles.submitBtnNavy,
              busy && styles.submitBtnDisabled,
            ]}
            onPress={handleSubmit}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color={theme.white} />
            ) : (
              <Text style={styles.submitBtnText}>
                {isRegister ? "Create Account" : "Sign In"}
              </Text>
            )}
          </TouchableOpacity>

          <Text style={styles.footerNote}>
            Legal research support — verify all authorities against primary sources.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: theme.paper },
  scrollContent: { flexGrow: 1, padding: 16, justifyContent: "center" },
  heroBanner: {
    height: 210,
    borderRadius: 14,
    overflow: "hidden",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  heroBannerImage: { borderRadius: 14 },
  heroTopTint: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 18,
    backgroundColor: "rgba(6, 26, 56, 0.55)",
    alignItems: "flex-start",
  },
  logo: { width: 145, height: 36 },
  heroBottomBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "rgba(6, 26, 56, 0.72)",
  },
  locationTag: {
    color: "#B9CDE6",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  tagline: { fontSize: 13, fontWeight: "600", color: theme.white },
  card: {
    backgroundColor: theme.white,
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.line,
  },
  tabRow: {
    flexDirection: "row",
    backgroundColor: theme.paper,
    borderRadius: 9,
    padding: 4,
    marginBottom: 18,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 7,
    alignItems: "center",
  },
  tabBtnActive: {
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: theme.line,
  },
  tabText: { fontSize: 13, fontWeight: "600", color: theme.muted },
  tabTextActive: { color: theme.navy, fontWeight: "700" },
  cardTitle: { fontSize: 22, fontWeight: "700", color: theme.deepNavy },
  cardSubtitle: { fontSize: 13, color: theme.muted, marginTop: 4, marginBottom: 16 },
  errorBox: {
    backgroundColor: "#FDEBEC",
    borderColor: "#F6C9CD",
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  errorText: { color: "#8B131D", fontSize: 12, fontWeight: "600" },
  label: { fontSize: 12, fontWeight: "700", color: theme.ink, marginBottom: 6 },
  roleRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  roleChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D4DDE9",
    alignItems: "center",
  },
  roleChipActive: {
    borderColor: theme.navy,
    backgroundColor: "#EDF3FB",
  },
  roleChipText: { fontSize: 12, fontWeight: "600", color: theme.ink },
  roleChipTextActive: { color: theme.navy, fontWeight: "700" },
  input: {
    backgroundColor: theme.white,
    borderWidth: 1,
    borderColor: "#D4DDE9",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: theme.ink,
    marginBottom: 14,
  },
  passwordWrap: { position: "relative", justifyContent: "center" },
  passwordInput: { paddingRight: 64 },
  showBtn: {
    position: "absolute",
    right: 10,
    top: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    backgroundColor: "#EFF3F9",
    borderRadius: 5,
  },
  showBtnText: { color: theme.navy, fontSize: 11, fontWeight: "700" },
  submitBtn: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 4,
  },
  submitBtnNavy: { backgroundColor: theme.navy },
  submitBtnRed: { backgroundColor: theme.red },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: { color: theme.white, fontSize: 14, fontWeight: "700" },
  footerNote: {
    marginTop: 14,
    fontSize: 11,
    color: theme.muted,
    textAlign: "center",
    lineHeight: 16,
  },
});
