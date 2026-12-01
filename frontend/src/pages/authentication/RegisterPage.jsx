import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Brand } from "../../components/common/Brand";
import { ArrowIcon } from "../../components/common/ArrowIcon";
import { useAuth } from "../../context/AuthContext";
import { extractErrorMessage } from "../../services/apiClient";

const ACCOUNT_ROLES = [
  { value: "individual_user", label: "Individual" },
  { value: "advocate", label: "Advocate" },
  { value: "law_student", label: "Law Student" },
];

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "individual_user",
    phone: "",
    barCouncilId: "",
    universityName: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await register(form);
      navigate("/app");
    } catch (err) {
      setError(extractErrorMessage(err, "Account creation failed."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <aside className="auth-showcase">
        <div className="auth-showcase-top">
          <Brand inverse />
          <Link to="/" className="auth-back-link">← Back to website</Link>
        </div>

        <div className="auth-showcase-body">
          <span className="eyebrow eyebrow-light">CREATE YOUR ACCOUNT</span>
          <h2>
            Start researching<br />with clarity<span className="accent-dot">.</span>
          </h2>
          <p>
            One unified account for web and mobile. Pay only for the credits you use,
            with transparent per-operation tariffs.
          </p>

          <div className="auth-highlights">
            <div className="auth-highlight-item">
              <span className="auth-highlight-num">₹99</span>
              <div>
                <strong>Flexible Credit Packs</strong>
                <small>Start with Mini (750 credits) — no mandatory subscription.</small>
              </div>
            </div>
            <div className="auth-highlight-item">
              <span className="auth-highlight-num">§</span>
              <div>
                <strong>Indian Kanoon &amp; RAG AI</strong>
                <small>Search judgments, compare cases, and analyse documents.</small>
              </div>
            </div>
            <div className="auth-highlight-item">
              <span className="auth-highlight-num">⌂</span>
              <div>
                <strong>Built for Teams &amp; Campuses</strong>
                <small>Upgrade anytime to JURION TEAMS, CAMPUS, or ENTERPRISE.</small>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-showcase-footer">
          ONE PLATFORM. EVERY LEGAL INSIGHT.
        </div>
      </aside>

      <section className="auth-form-panel">
        <div className="auth-form-card">
          <div className="auth-card-brand">
            <Brand />
          </div>
          <div className="auth-form-header">
            <span className="eyebrow">GET STARTED</span>
            <h1>Create JURION Account</h1>
            <p>Choose your profile type and set up your research workspace.</p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="form-field">
              <label>Account Type</label>
              <div className="role-selector-grid" role="group" aria-label="Account type">
                {ACCOUNT_ROLES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={`role-option-btn${form.role === item.value ? " active" : ""}`}
                    onClick={() => setForm({ ...form, role: item.value })}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="reg-name">Full Name</label>
                <input
                  id="reg-name"
                  required
                  placeholder="Adv. Priya Sharma"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label htmlFor="reg-phone">Phone (Optional)</label>
                <input
                  id="reg-phone"
                  type="tel"
                  placeholder="+91 98XXXXXXXX"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="reg-email">Email Address</label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                placeholder="name@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            {form.role === "advocate" && (
              <div className="form-field">
                <label htmlFor="reg-bar">Bar Council Enrolment ID (Optional)</label>
                <input
                  id="reg-bar"
                  placeholder="e.g., D/1234/2020"
                  value={form.barCouncilId}
                  onChange={(e) => setForm({ ...form, barCouncilId: e.target.value })}
                />
              </div>
            )}

            {form.role === "law_student" && (
              <div className="form-field">
                <label htmlFor="reg-uni">University / Law College (Optional)</label>
                <input
                  id="reg-uni"
                  placeholder="e.g., National Law University"
                  value={form.universityName}
                  onChange={(e) => setForm({ ...form, universityName: e.target.value })}
                />
              </div>
            )}

            <div className="form-field">
              <label htmlFor="reg-pass">Password (minimum 8 characters)</label>
              <div className="password-input-wrap">
                <input
                  id="reg-pass"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  placeholder="Create a strong password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button type="submit" className="button button-red auth-submit-btn" disabled={busy}>
              {busy ? "Creating account..." : (
                <>
                  <span>Create Account</span>
                  <ArrowIcon />
                </>
              )}
            </button>
          </form>

          <div className="auth-form-footer">
            <span>
              Already registered?{" "}
              <Link to="/login" className="login-link">Sign in</Link>
            </span>
            <Link to="/book-demo" className="login-link">Institutional plan?</Link>
          </div>

          <p className="auth-legal-note">
            By creating an account, you agree to our{" "}
            <Link to="/terms">Terms</Link> and <Link to="/privacy-policy">Privacy Policy</Link>.
          </p>
        </div>
      </section>
    </div>
  );
}
