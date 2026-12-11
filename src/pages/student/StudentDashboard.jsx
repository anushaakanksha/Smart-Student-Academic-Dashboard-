import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./StudentDashboard.css";

const API_URL = "http://localhost:5000/api/student/dashboard";

const sections = [
  { id: "overview", label: "Overview", icon: "▦" },
  { id: "attendance", label: "Attendance", icon: "◷" },
  { id: "assignments", label: "Assignments", icon: "▤" },
  { id: "results", label: "Results", icon: "▥" },
];

const semesters = Array.from({ length: 8 }, (_, index) => index + 1);

const dateLabel = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const safeArray = (value) => (Array.isArray(value) ? value : []);

export default function StudentDashboard() {
  const navigate = useNavigate();

  const [active, setActive] = useState("overview");
  const [selectedSemester, setSelectedSemester] = useState(1);
  const [data, setData] = useState({
    student: {},
    attendance: [],
    assignments: [],
    results: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingAssignmentId, setUpdatingAssignmentId] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(API_URL, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      setData({
        student: response.data?.student || {},
        attendance: safeArray(response.data?.attendance),
        assignments: safeArray(response.data?.assignments),
        results: safeArray(response.data?.results),
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load your academic records. Check that the backend is running."
      );

      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    sessionStorage.clear();
    window.location.replace("/login");
  };

  const markAssignmentCompleted = async (assignmentId) => {
    try {
      setUpdatingAssignmentId(assignmentId);
      const response = await axios.patch(
        `http://localhost:5000/api/student/assignments/${assignmentId}/status`,
        { status: "Completed" },
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );

      const updatedAssignment = response.data?.assignment;
      setData((current) => ({
        ...current,
        assignments: current.assignments.map((item) =>
          item._id === assignmentId
            ? { ...item, ...(updatedAssignment || {}), status: updatedAssignment?.status || "Submitted" }
            : item
        ),
      }));
    } catch (err) {
      setError(err.response?.data?.message || "Could not update assignment status. Please try again.");
    } finally {
      setUpdatingAssignmentId("");
    }
  };

  const student = data.student || {};
  const firstName = student.name?.trim().split(/\s+/)[0] || "Student";

  const attendance = useMemo(
    () => data.attendance.filter((record) => Number(record.semester) === selectedSemester),
    [data.attendance, selectedSemester]
  );

  const assignments = useMemo(
    () => data.assignments.filter((record) => Number(record.semester) === selectedSemester),
    [data.assignments, selectedSemester]
  );

  const results = useMemo(
    () => data.results.filter((record) => Number(record.semester) === selectedSemester),
    [data.results, selectedSemester]
  );

  const present = attendance.filter((record) => record.status === "Present").length;
  const absent = attendance.filter((record) => record.status === "Absent").length;
  const late = attendance.filter((record) => record.status === "Late").length;
  const attendanceRate = attendance.length
    ? Math.round((present / attendance.length) * 100)
    : null;

  const pending = assignments.filter((record) => record.status === "Assigned").length;
  const average = results.length
    ? Math.round(
        results.reduce((sum, result) => {
          const maxMarks = Number(result.maxMarks) || 0;
          const marks = Number(result.marks) || 0;
          return sum + (maxMarks > 0 ? (marks / maxMarks) * 100 : 0);
        }, 0) / results.length
      )
    : null;

  const activeSection = sections.find((section) => section.id === active);

  return (
    <div className="student-shell">
      <aside className="student-sidebar">
        <div className="student-brand">
          <span className="student-brand-mark">S</span>
          <span>
            <strong>Smart Student</strong>
            <small>STUDENT PORTAL</small>
          </span>
        </div>

        <p className="student-menu-label">MY LEARNING</p>

        <nav className="student-nav" aria-label="Student dashboard">
          {sections.map((section) => (
            <button
              type="button"
              key={section.id}
              className={`student-nav-item ${active === section.id ? "active" : ""}`}
              onClick={() => setActive(section.id)}
            >
              <span>{section.icon}</span>
              {section.label}
            </button>
          ))}
        </nav>

        <div className="student-side-bottom">
          <div className="student-help">
            <span>✦</span>
            <strong>Keep going!</strong>
            <p>Your learning journey is moving forward, one day at a time.</p>
          </div>

          <button type="button" className="student-profile" onClick={logout}>
            <span className="student-avatar">{firstName.charAt(0).toUpperCase()}</span>
            <span>
              <strong>{student.name || "Student"}</strong>
              <small>Log out</small>
            </span>
            <b>↗</b>
          </button>
        </div>
      </aside>

      <main className="student-main">
        <header className="student-topbar">
          <div>
            <span>Student portal</span>
            <b>/</b>
            <strong>{activeSection?.label || "Overview"}</strong>
          </div>

          <div className="student-top-actions">
            <span className="student-status">
              <i /> Academic records
            </span>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              aria-label="Refresh records"
            >
              ↻
            </button>
            <button
              type="button"
              className="student-top-avatar"
              onClick={logout}
            >
              {firstName.charAt(0).toUpperCase()}
            </button>
          </div>
        </header>

        <div className="student-content">
          {active === "overview" ? (
            <>
              <section className="student-welcome">
                <div>
                  <span className="student-eyebrow">YOUR ACADEMIC SPACE</span>
                  <h1>
                    Welcome back, {firstName}
                    <span>✦</span>
                  </h1>
                  <p>Here’s what’s happening with your studies.</p>
                </div>

                <div className="student-profile-card">
                  <span className="profile-big-avatar">
                    {firstName.charAt(0).toUpperCase()}
                  </span>
                  <span>
                    <strong>{student.name || "Student"}</strong>
                    <small>Roll no. {student.rollNumber || "—"}</small>
                  </span>
                </div>
              </section>

              {error && (
                <div className="student-error">
                  {error}
                  <button onClick={loadData} type="button">Retry</button>
                </div>
              )}

              <section className="student-hero">
                <div>
                  <span className="student-hero-tag">YOUR JOURNEY, YOUR PACE</span>
                  <h2>Small steps lead<br />to big achievements.</h2>
                  <p>Stay curious, keep showing up, and celebrate your progress.</p>
                </div>
                <div className="student-hero-art" aria-hidden="true">
                  <div className="student-hero-circle" />
                  <div className="student-hero-book">✦<span>✦</span></div>
                </div>
              </section>

              <section className="student-detail-strip">
                <div>
                  <small>REGISTRATION NUMBER</small>
                  <strong>{student.registrationNumber || "Not added"}</strong>
                </div>
                <div>
                  <small>COURSE</small>
                  <strong>{student.course || "Not added"}</strong>
                </div>
                <div>
                  <small>DEPARTMENT</small>
                  <strong>{student.department || "Not added"}</strong>
                </div>
                <div>
                  <small>EMAIL</small>
                  <strong>{student.email || "Not added"}</strong>
                </div>
              </section>

              <section className="student-section-title">
                <div>
                  <h2>My academic snapshot</h2>
                  <p>Academic progress for the selected semester</p>
                </div>
                <span className="record-updated">
                  {loading ? "Updating…" : "● Up to date"}
                </span>
              </section>

              <section className="student-semester-toolbar overview-semester-toolbar">
                <div>
                  <label htmlFor="overview-semester">Overview semester</label>
                  <small>Change semester to update all overview figures below.</small>
                </div>
                <select id="overview-semester" value={selectedSemester} onChange={(event) => setSelectedSemester(Number(event.target.value))}>
                  {semesters.map((semester) => <option value={semester} key={semester}>Semester {semester}</option>)}
                </select>
              </section>

              <section className="student-stats">
                <Metric
                  icon="◷"
                  label="ATTENDANCE"
                  value={
                    attendanceRate === null ? "—" : `${attendanceRate}%`
                  }
                  note={`${present} present of ${attendance.length} recorded`}
                  tone="lavender"
                />
                <Metric
                  icon="▤"
                  label="PENDING ASSIGNMENTS"
                  value={pending}
                  note={`${assignments.length} assignments in Semester ${selectedSemester}`}
                  tone="peach"
                />
                <Metric
                  icon="✧"
                  label="AVERAGE RESULT"
                  value={
                    average === null ? "—" : `${average}%`
                  }
                  note={`${results.length} result${results.length === 1 ? "" : "s"} in Semester ${selectedSemester}`}
                  tone="mint"
                />
              </section>

              <section className="student-lower-grid">
                <article className="student-panel">
                  <div className="student-panel-heading">
                    <div>
                      <h3>Upcoming assignments</h3>
                      <p>Keep an eye on your due dates</p>
                    </div>
                    <button type="button" onClick={() => setActive("assignments")}>
                      View all →
                    </button>
                  </div>

                  {loading ? (
                    <EmptyStudentState text="Loading your assignments…" />
                  ) : assignments.filter((a) => a.status === "Assigned").length ? (
                    <div className="student-list">
                      {assignments
                        .filter((a) => a.status === "Assigned")
                        .slice(0, 4)
                        .map((assignment) => (
                          <div className="student-list-row" key={assignment._id}>
                            <span className="student-list-icon peach">▤</span>
                            <span className="student-list-copy">
                              <strong>{assignment.title}</strong>
                              <small>
                                Semester {assignment.semester} · {assignment.course} · Due{" "}
                                {dateLabel(assignment.dueDate)}
                              </small>
                            </span>
                            <span className="student-pill">Assigned</span>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <EmptyStudentState text="No pending assignments. You're all caught up!" />
                  )}
                </article>

                <article className="student-panel">
                  <div className="student-panel-heading">
                    <div>
                      <h3>Recent results</h3>
                      <p>Your latest marks and grades</p>
                    </div>
                    <button type="button" onClick={() => setActive("results")}>
                      View all →
                    </button>
                  </div>

                  {loading ? (
                    <EmptyStudentState text="Loading your results…" />
                  ) : results.length ? (
                    <div className="student-list">
                      {results.slice(0, 4).map((result) => (
                        <div className="student-list-row" key={result._id}>
                          <span className="student-list-icon mint">✧</span>
                          <span className="student-list-copy">
                            <strong>{result.subject}</strong>
                            <small>Semester {result.semester} · {result.term || result.course}</small>
                          </span>
                          <strong className="student-marks">
                            {result.marks}/{result.maxMarks}
                          </strong>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyStudentState text="Your results will appear here when they’re published." />
                  )}
                </article>
              </section>
            </>
          ) : (
            <>
              <section className="student-page-heading">
                <span className="student-eyebrow">MY LEARNING</span>
                <h1>{activeSection?.label}</h1>
                <p>
                  {active === "attendance"
                    ? "Your attendance records for the selected semester."
                    : active === "assignments"
                    ? "Your coursework and deadlines for the selected semester."
                    : "Your marks and academic results for the selected semester."}
                </p>
              </section>

              {error && (
                <div className="student-error">
                  {error}
                  <button onClick={loadData} type="button">Retry</button>
                </div>
              )}

              <section className="student-semester-toolbar">
                <div>
                  <label htmlFor="student-semester">Select semester</label>
                  <small>Only records from the selected semester are displayed.</small>
                </div>
                <select
                  id="student-semester"
                  value={selectedSemester}
                  onChange={(event) => setSelectedSemester(Number(event.target.value))}
                >
                  {semesters.map((semester) => (
                    <option value={semester} key={semester}>
                      Semester {semester}
                    </option>
                  ))}
                </select>
              </section>

              {active === "attendance" ? (
                <>
                  <section className="student-stats student-semester-stats">
                    <Metric icon="◷" label="ATTENDANCE" value={attendanceRate === null ? "—" : `${attendanceRate}%`} note={`${present} present out of ${attendance.length} classes`} tone="lavender" />
                    <Metric icon="×" label="ABSENT" value={absent} note="Classes marked absent" tone="peach" />
                    <Metric icon="◷" label="LATE" value={late} note="Classes marked late" tone="mint" />
                  </section>
                  <StudentRecords
                    title={`Semester ${selectedSemester} attendance`}
                    count={attendance.length}
                    loading={loading}
                    empty={`No attendance records have been added for Semester ${selectedSemester}.`}
                    headers={["Date", "Course", "Department", "Status"]}
                    rows={attendance.map((record) => [
                      dateLabel(record.date),
                      record.course,
                      record.department,
                      <span className={`student-result-pill ${(record.status || "").toLowerCase()}`} key={record._id}>
                        {record.status}
                      </span>,
                    ])}
                  />
                  <p className="student-schema-note">
                    Your current Attendance record structure does not contain a subject field, so attendance is shown by date, course and status.
                  </p>
                </>
              ) : active === "assignments" ? (
                <StudentRecords
                  title={`Semester ${selectedSemester} assignments`}
                  count={assignments.length}
                  loading={loading}
                  empty={`No assignments have been added for Semester ${selectedSemester}.`}
                  headers={["Assignment", "Course / department", "Due date", "Status", "Action"]}
                  rows={assignments.map((record) => [
                    <>
                      <strong>{record.title}</strong>
                      <small>{record.description || "—"}</small>
                    </>,
                    <>
                      {record.course}
                      <small>{record.department}</small>
                    </>,
                    dateLabel(record.dueDate),
                    <span className={`student-result-pill ${record.status === "Assigned" ? "assigned" : "completed"}`} key={record._id}>
                      {record.status === "Assigned" ? "Pending" : "Completed"}
                    </span>,
                    record.status === "Assigned" ? (
                      <button
                        type="button"
                        className="student-complete-button"
                        disabled={updatingAssignmentId === record._id}
                        onClick={() => markAssignmentCompleted(record._id)}
                      >
                        {updatingAssignmentId === record._id ? "Saving…" : "Mark as completed"}
                      </button>
                    ) : <span className="student-completed-label">✓ Completed</span>,
                  ])}
                />
              ) : (
                <>
                  <section className="student-stats student-semester-stats">
                    <Metric icon="✧" label="SUBJECTS / RESULTS" value={results.length} note="Results in this semester" tone="mint" />
                    <Metric icon="▥" label="AVERAGE PERCENTAGE" value={average === null ? "—" : `${average}%`} note="Calculated from recorded marks" tone="lavender" />
                    <Metric icon="✓" label="RESULT STATUS" value={results.length ? "Published" : "—"} note={results.length ? "Marks are available" : "No result records"} tone="peach" />
                  </section>
                  <StudentRecords
                    title={`Semester ${selectedSemester} results`}
                    count={results.length}
                    loading={loading}
                    empty={`No results have been added for Semester ${selectedSemester}.`}
                    headers={["Subject", "Course / department", "Term", "Marks", "Percentage"]}
                    rows={results.map((record) => {
                      const marks = Number(record.marks) || 0;
                      const maxMarks = Number(record.maxMarks) || 0;
                      const percentage = maxMarks > 0 ? `${Math.round((marks / maxMarks) * 100)}%` : "—";
                      return [
                        record.subject,
                        <>
                          {record.course}
                          <small>{record.department}</small>
                        </>,
                        record.term || "—",
                        `${marks} / ${maxMarks}`,
                        percentage,
                      ];
                    })}
                  />
                  <p className="student-schema-note">
                    SGPA cannot be calculated from the current Result model because it stores marks and maximum marks, but not subject credits or grade points.
                  </p>
                </>
              )}
            </>
          )}

          <footer className="student-footer">
            Smart Student · Academic Management System
            <span>Keep learning ✦</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function Metric({ icon, label, value, note, tone }) {
  return (
    <article className="student-metric">
      <div className="student-metric-top">
        <span className={`student-list-icon ${tone}`}>{icon}</span>
        <small>{label}</small>
      </div>
      <strong className="student-metric-value">{value}</strong>
      <span className="student-metric-note">{note}</span>
    </article>
  );
}

function EmptyStudentState({ text }) {
  return (
    <div className="student-empty-inline">
      <span>✦</span>
      <p>{text}</p>
    </div>
  );
}

function StudentRecords({ title, count, headers, rows, loading, empty }) {
  return (
    <section className="student-panel student-record-panel">
      <div className="student-panel-heading">
        <div>
          <h3>
            {title} <span className="student-count">{count}</span>
          </h3>
          <p>Information saved by your academic administrator</p>
        </div>
      </div>

      {loading ? (
        <EmptyStudentState text="Loading your records…" />
      ) : rows.length ? (
        <div className="student-table-wrap">
          <table className="student-table">
            <thead>
              <tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="student-empty-state">
          <span>▤</span>
          <strong>No records yet</strong>
          <p>{empty}</p>
        </div>
      )}
    </section>
  );
}
