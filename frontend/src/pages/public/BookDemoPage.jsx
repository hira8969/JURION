import { useState } from "react";
import { publicService } from "../../services/publicService";
import { extractErrorMessage } from "../../services/apiClient";

export function BookDemoPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    organizationName: "",
    productInterest: "JURION_TEAMS",
    teamSize: "10-50",
    message: "",
  });
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await publicService.submitDemoEnquiry(form);
      setFeedback({ type: "success", text: res.message || "Demo enquiry submitted." });
      setForm({ name: "", email: "", phone: "", organizationName: "", productInterest: "JURION_TEAMS", teamSize: "10-50", message: "" });
    } catch (err) {
      setFeedback({ type: "error", text: extractErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="public-page-container">
      <div className="public-page-hero">
        <span className="eyebrow">INSTITUTIONAL &amp; ENTERPRISE ENQUIRIES</span>
        <h1>Book a JURION Demo</h1>
        <p>Schedule a tailored walkthrough of JURION TEAMS, JURION CAMPUS, or JURION ENTERPRISE for your organisation.</p>
      </div>
      <div className="panel" style={{ maxWidth: "680px" }}>
        {feedback.text && (
          <div className={`alert ${feedback.type === "success" ? "alert-success" : "alert-error"}`}>
            {feedback.text}
          </div>
        )}
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="demo-name">Full Name</label>
              <input id="demo-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-field">
              <label htmlFor="demo-email">Work / Institutional Email</label>
              <input id="demo-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="demo-org">Organisation / University Name</label>
              <input id="demo-org" required value={form.organizationName} onChange={(e) => setForm({ ...form, organizationName: e.target.value })} />
            </div>
            <div className="form-field">
              <label htmlFor="demo-product">Product Interest</label>
              <select id="demo-product" value={form.productInterest} onChange={(e) => setForm({ ...form, productInterest: e.target.value })}>
                <option value="JURION_TEAMS">JURION TEAMS (Law Firms)</option>
                <option value="JURION_CAMPUS">JURION CAMPUS (Universities)</option>
                <option value="JURION_ENTERPRISE">JURION ENTERPRISE (Corporate Legal)</option>
              </select>
            </div>
          </div>
          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="demo-phone">Phone Number</label>
              <input id="demo-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="form-field">
              <label htmlFor="demo-size">Team / Campus Size</label>
              <input id="demo-size" value={form.teamSize} onChange={(e) => setForm({ ...form, teamSize: e.target.value })} />
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="demo-msg">Requirements</label>
            <textarea id="demo-msg" rows="4" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? "Submitting..." : "Request Demonstration"}
          </button>
        </form>
      </div>
    </div>
  );
}

