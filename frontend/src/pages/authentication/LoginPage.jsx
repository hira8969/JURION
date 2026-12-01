import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Brand } from "../../components/common/Brand";
import { ArrowIcon } from "../../components/common/ArrowIcon";
import { useAuth } from "../../context/AuthContext";
import { extractErrorMessage } from "../../services/apiClient";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await login({ email, password });
      const role = result?.user?.role;
      if (role === "super_admin") {
        navigate("/admin");
      } else {
        navigate("/app");
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Invalid email or password."));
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
          <span className="eyebrow eyebrow-light">LEGAL INTELLIGENCE PLATFORM</span>
          <h2>
            Legal Research.<br />Reimagined<span className="accent-dot">.</span>
          </h2>
          <p>
            Sign in to access Indian case law search, source-grounded JURION AI,
            document intelligence, and your prepaid credit wallet.
          </p>

          <div className="auth-highlights">
            <div className="auth-highlight-item">
              <span className="auth-highlight-num">01</span>
              <div>
                <strong>Source-Grounded Research</strong>
                <small>Every AI answer links back to retrieved primary authorities.</small>
              </div>
            </div>
            <div className="auth-highlight-item">
              <span className="auth-highlight-num">02</span>
              <div>
                <strong>Zero-Risk Credit Wallet</strong>
                <small>Credits are reserved before execution and released on failure.</small>
              </div>
            </div>
            <div className="auth-highlight-item">
              <span className="auth-highlight-num">03</span>
              <div>
                <strong>Confidential Workspace</strong>
                <small>Tenant-isolated research history, saved cases, and uploads.</small>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-showcase-footer">
          JURION · Intelligence Behind Every Legal Decision.
        </div>
      </aside>

      <section className="auth-form-panel">
        <div className="auth-form-card">
          <div className="auth-card-brand">
            <Brand />
          </div>
          <div className="auth-form-header">
          <span className="eyebrow">Account access</span>
            <h1>Sign in to JURION</h1>
            <p>Enter your registered email and password to continue.</p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="name@chambers.in"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="login-password">Password</label>
              <div className="password-input-wrap">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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

            <button type="submit" className="button button-primary auth-submit-btn" disabled={busy}>
              {busy ? "Signing in..." : (
                <>
                  <span>Sign in to Workspace</span>
                  <ArrowIcon />
                </>
              )}
            </button>
          </form>

          <div className="auth-form-footer">
            <Link to="/forgot-password" className="login-link">Forgot password?</Link>
            <span>
              New to JURION?{" "}
              <Link to="/register" className="login-link">Create account</Link>
            </span>
          </div>

          <p className="auth-legal-note">
            By signing in, you agree to our{" "}
            <Link to="/terms">Terms</Link> and <Link to="/privacy-policy">Privacy Policy</Link>.
          </p>
        </div>
      </section>
    </div>
  );
}
