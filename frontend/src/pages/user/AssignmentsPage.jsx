import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { ROLES } from "../../constants/roles";
import { extractErrorMessage } from "../../services/apiClient";
import { practiceManagementService } from "../../services/practiceManagementService";

const EMPTY_FORM = { title: "", studentEmail: "", description: "", dueAt: "" };

function displayDate(value) {
  return value ? new Date(value).toLocaleDateString() : "No due date";
}

export function AssignmentsPage() {
  const { user } = useAuth();
  const isAdvocate = user?.role === ROLES.ADVOCATE;
  const [assignments, setAssignments] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submissions, setSubmissions] = useState({});
  const [feedback, setFeedback] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadAssignments() {
    try {
      setAssignments(await practiceManagementService.listAssignments());
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load assignments."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAssignments();
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await practiceManagementService.createAssignment(form);
      setForm(EMPTY_FORM);
      setNotice("Assignment sent to the law student.");
      await loadAssignments();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to create assignment."));
    } finally {
      setSaving(false);
    }
  }

  async function runAction(action, successMessage) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(successMessage);
      await loadAssignments();
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to update assignment."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">{isAdvocate ? "ADVOCATE WORKSPACE" : "LAW STUDENT WORKSPACE"}</span>
          <h1>Assignments</h1>
          <p>{isAdvocate ? "Delegate legal research and drafting tasks, then review student submissions." : "Track assigned work, submit your research, and read advocate feedback."}</p>
        </div>
        <span className="credit-pill">{assignments.length} assignments</span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-info">{notice}</div>}

      {isAdvocate && (
        <div className="panel">
          <h2>Assign work to a law student</h2>
          <form className="form-grid" onSubmit={handleCreate}>
            <div className="form-field">
              <label htmlFor="assignment-title">Assignment title</label>
              <input id="assignment-title" value={form.title} maxLength="160" required onChange={(event) => setForm({ ...form, title: event.target.value })} />
            </div>
            <div className="form-field">
              <label htmlFor="student-email">Student account email</label>
              <input id="student-email" type="email" value={form.studentEmail} maxLength="254" required onChange={(event) => setForm({ ...form, studentEmail: event.target.value })} />
            </div>
            <div className="form-field">
              <label htmlFor="assignment-due">Due date</label>
              <input id="assignment-due" type="date" value={form.dueAt} onChange={(event) => setForm({ ...form, dueAt: event.target.value })} />
            </div>
            <div className="form-field">
              <label htmlFor="assignment-description">Instructions</label>
              <textarea id="assignment-description" rows="4" maxLength="5000" value={form.description} required onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </div>
            <button className="button button-primary" type="submit" disabled={saving}>{saving ? "Sending..." : "Assign task"}</button>
          </form>
        </div>
      )}

      <div className="panel">
        <h2>{isAdvocate ? "Assigned work" : "Your tasks"}</h2>
        {loading ? <p>Loading assignments...</p> : assignments.length === 0 ? (
          <p>{isAdvocate ? "You have not assigned any student tasks yet." : "No assignments have been assigned to you yet."}</p>
        ) : (
          <div className="form-grid">
            {assignments.map((assignment) => {
              const status = assignment.status;
              const canSubmit = !isAdvocate && ["assigned", "in_progress", "revision_requested"].includes(status);
              return (
                <section className="result-item" key={assignment._id}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0 }}>{assignment.title}</h3>
                    <span className="badge">{status.replace(/_/g, " ")}</span>
                  </div>
                  <p>{assignment.description}</p>
                  <p><strong>Due:</strong> {displayDate(assignment.dueAt)}</p>
                  {isAdvocate && <p><strong>Assigned to:</strong> {assignment.studentId?.name} · {assignment.studentId?.email}</p>}
                  {!isAdvocate && <p><strong>Assigned by:</strong> {assignment.advocateId?.name || "Advocate"}</p>}
                  {assignment.submission && (
                    <div className="alert alert-info">
                      <strong>Student submission</strong>
                      <p style={{ whiteSpace: "pre-wrap", marginBottom: 0 }}>{assignment.submission}</p>
                    </div>
                  )}
                  {assignment.feedback && (
                    <div className="alert alert-info">
                      <strong>Advocate feedback</strong>
                      <p style={{ whiteSpace: "pre-wrap", marginBottom: 0 }}>{assignment.feedback}</p>
                    </div>
                  )}

                  {!isAdvocate && status === "assigned" && (
                    <button className="button button-outline" type="button" disabled={saving} onClick={() => runAction(
                      () => practiceManagementService.markInProgress(assignment._id),
                      "Assignment marked in progress."
                    )}>Start working</button>
                  )}
                  {canSubmit && (
                    <form className="form-grid" onSubmit={(event) => {
                      event.preventDefault();
                      runAction(
                        () => practiceManagementService.submitAssignment(assignment._id, submissions[assignment._id] || ""),
                        "Submission sent for review."
                      );
                    }}>
                      <div className="form-field">
                        <label htmlFor={`submission-${assignment._id}`}>Your submission</label>
                        <textarea
                          id={`submission-${assignment._id}`}
                          rows="5"
                          maxLength="10000"
                          required
                          value={submissions[assignment._id] ?? assignment.submission ?? ""}
                          onChange={(event) => setSubmissions({ ...submissions, [assignment._id]: event.target.value })}
                        />
                      </div>
                      <button className="button button-primary" type="submit" disabled={saving}>Submit for review</button>
                    </form>
                  )}
                  {isAdvocate && status === "submitted" && (
                    <div className="form-grid">
                      <div className="form-field">
                        <label htmlFor={`feedback-${assignment._id}`}>Review feedback</label>
                        <textarea
                          id={`feedback-${assignment._id}`}
                          rows="3"
                          maxLength="5000"
                          value={feedback[assignment._id] ?? assignment.feedback ?? ""}
                          onChange={(event) => setFeedback({ ...feedback, [assignment._id]: event.target.value })}
                        />
                      </div>
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        <button className="button button-primary" type="button" disabled={saving} onClick={() => runAction(
                          () => practiceManagementService.reviewAssignment(assignment._id, "approved", feedback[assignment._id] ?? ""),
                          "Submission approved."
                        )}>Approve</button>
                        <button className="button button-outline" type="button" disabled={saving} onClick={() => runAction(
                          () => practiceManagementService.reviewAssignment(assignment._id, "revision_requested", feedback[assignment._id] ?? ""),
                          "Revision requested."
                        )}>Request revision</button>
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
