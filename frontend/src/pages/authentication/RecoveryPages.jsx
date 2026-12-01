import { useState } from "react";
import { Link } from "react-router-dom";
import { Brand } from "../../components/common/Brand";
import { authService } from "../../services/authService";
import { extractErrorMessage } from "../../services/apiClient";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const res = await authService.forgotPassword(email);
      setMessage(
        res?.resetToken
          ? `Reset token issued (dev mode): ${res.resetToken}`
          : "If an account exists for this email, reset instructions have been sent."
      );
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Brand />
        <h1>Reset password</h1>
        <p>Enter your registered email address to receive a password reset token.</p>
        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="fp-email">Email</label>
            <input id="fp-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button type="submit" className="button button-primary">Send Reset Instructions</button>
        </form>
        <div style={{ marginTop: "16px", fontSize: "12px" }}>
          <Link to="/reset-password" className="login-link">Have a reset token?</Link>
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await authService.resetPassword(token, newPassword);
      setStatus("Password updated. You can now sign in.");
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Brand />
        <h1>Choose a new password</h1>
        {error && <div className="alert alert-error">{error}</div>}
        {status && <div className="alert alert-success">{status}</div>}
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="rp-token">Reset Token</label>
            <input id="rp-token" required value={token} onChange={(e) => setToken(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="rp-pass">New Password</label>
            <input id="rp-pass" type="password" minLength={8} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <button type="submit" className="button button-primary">Update Password</button>
        </form>
        <div style={{ marginTop: "16px", fontSize: "12px" }}>
          <Link to="/login" className="login-link">Back to Sign in</Link>
        </div>
      </div>
    </div>
  );
}

export function VerifyEmailPage() {
  const [token, setToken] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await authService.verifyEmail(token);
      setStatus("Email verified successfully.");
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Brand />
        <h1>Verify Email</h1>
        {error && <div className="alert alert-error">{error}</div>}
        {status && <div className="alert alert-success">{status}</div>}
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="ve-token">Verification Token</label>
            <input id="ve-token" required value={token} onChange={(e) => setToken(e.target.value)} />
          </div>
          <button type="submit" className="button button-primary">Verify Email</button>
        </form>
      </div>
    </div>
  );
}

