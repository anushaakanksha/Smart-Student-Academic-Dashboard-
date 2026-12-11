
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./AdminDashboard.css";

const API_URL = "http://localhost:5000/api/admin";

const semesters = Array.from({ length: 8 }, (_, i) => ({
  value: String(i + 1),
  label: `Semester ${i + 1}`,
}));

const navItems = [
  { id: "overview", label: "Overview", icon: "▦" },
  { id: "students", label: "Students", icon: "♙" },
  { id: "attendance", label: "Attendance", icon: "◷" },
  { id: "assignments", label: "Assignments", icon: "▤" },
  { id: "results", label: "Results", icon: "▥" },
];

const titles = {
  students: {
    title: "Student directory",
    description: "Add students and manage their academic details.",
    button: "Add student",
  },
  attendance: {
    title: "Attendance",
    description: "Record attendance semester-wise.",
    button: "Add attendance",
  },
  assignments: {
    title: "Assignments",
    description: "Create assignments for individual students.",
    button: "Add assignment",
  },
  results: {
    title: "Results & grades",
    description: "Enter subject marks for a selected semester.",
    button: "Add result",
  },
};

const today = new Date().toISOString().slice(0, 10);

const defaultForms = {
  students: {
    name: "",
    rollNumber: "",
    registrationNumber: "",
    course: "",
    department: "",
    email: "",
    password: "",
  },
  attendance: {
    rollNumber: "",
    studentName: "",
    registrationNumber: "",
    course: "",
    department: "",
    semester: "1",
    date: today,
    status: "Present",
    notes: "",
  },
  assignments: {
    title: "",
    rollNumber: "",
    studentName: "",
    registrationNumber: "",
    course: "",
    department: "",
    semester: "1",
    dueDate: today,
    status: "Assigned",
    description: "",
  },
  results: {
    rollNumber: "",
    studentName: "",
    registrationNumber: "",
    course: "",
    department: "",
    semester: "1",
    subject: "",
    marks: "",
    maxMarks: "100",
    term: "",
  },
};

const emptyRecords = {
  students: [],
  attendance: [],
  assignments: [],
  results: [],
};

const dateLabel = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

function Icon({ children }) {
  return (
    <span className="admin-icon" aria-hidden="true">
      {children}
    </span>
  );
}

function Field({
  label,
  name,
  value,
  onChange,
  required = true,
  type = "text",
  placeholder,
  options,
  min,
  max,
  readOnly = false,
}) {
  return (
    <label className="admin-field">
      <span>
        {label}
        {required && <i> *</i>}
      </span>

      {options ? (
        <select
          name={name}
          value={value}
          onChange={onChange}
          required={required}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          rows={3}
        />
      ) : (
        <input
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          min={min}
          max={max}
          readOnly={readOnly}
        />
      )}
    </label>
  );
}

function IdentityCell({ name, roll }) {
  return (
    <span className="identity-cell">
      <span className="identity-avatar">
        {(name || "S").charAt(0).toUpperCase()}
      </span>
      <span>
        <strong>{name || "—"}</strong>
        <small>{roll || "—"}</small>
      </span>
    </span>
  );
}

function StatusPill({ value }) {
  const normalized = String(value || "").toLowerCase();

  let statusClass = "status-neutral";

  if (
    ["present", "submitted", "reviewed", "completed"].includes(normalized)
  ) {
    statusClass = "status-good";
  } else if (["absent", "pending"].includes(normalized)) {
    statusClass = "status-bad";
  }

  return (
    <span className={`status-pill ${statusClass}`}>
      {value || "—"}
    </span>
  );
}

function LoadingState() {
  return (
    <div className="empty-state">
      <span className="loading-dot" />
      <strong>Loading records…</strong>
      <p>Fetching the latest data from your database.</p>
    </div>
  );
}

function EmptyState({ title, text }) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon">▤</span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}

function StudentTable({ students, compact = false, onEdit }) {
  return (
    <div className="table-scroll">
      <table className="records-table">
        <thead>
          <tr>
            <th>Student</th>
            <th>Registration no.</th>
            <th>Course</th>
            <th>Department</th>
            <th>Email</th>
            {!compact && (
              <>
                <th>Added</th>
                <th>Profile</th>
              </>
            )}
          </tr>
        </thead>

        <tbody>
          {students.map((student) => (
            <tr key={student._id}>
              <td>
                <IdentityCell
                  name={student.name}
                  roll={student.rollNumber}
                />
              </td>
              <td>{student.registrationNumber || "—"}</td>
              <td>{student.course || "—"}</td>
              <td>{student.department || "—"}</td>
              <td>{student.email || "—"}</td>

              {!compact && (
                <>
                  <td>{dateLabel(student.createdAt)}</td>
                  <td>
                    <button
                      type="button"
                      className="edit-profile-button"
                      onClick={() => onEdit?.(student)}
                    >
                      Edit details
                    </button>
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RecordTable({
  title,
  count,
  rows,
  columns,
  loading,
  emptyText,
}) {
  return (
    <section className="panel records-panel">
      <div className="records-toolbar">
        <div>
          <h2>
            {title} <span className="count-badge">{count}</span>
          </h2>
          <p>Records saved in your academic database</p>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : rows.length ? (
        <div className="table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                {columns.map(([name]) => (
                  <th key={name}>{name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row._id}>
                  {columns.map(([name, render]) => (
                    <td key={name}>{render(row)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Nothing here yet" text={emptyText} />
      )}
    </section>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState("overview");
  const [records, setRecords] = useState(emptyRecords);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [form, setForm] = useState({ ...defaultForms.students });
  const [search, setSearch] = useState("");
  const [lastStudentCredentials, setLastStudentCredentials] =
    useState(null);
  const [editingStudentId, setEditingStudentId] = useState(null);

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  }, []);

  const firstName = user.name?.trim().split(/\s+/)[0] || "Admin";
  const token = localStorage.getItem("token");

  const authorizedRequest = useCallback(
    (url, options = {}) =>
      axios({
        url: `${API_URL}${url}`,
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
      }),
    [token]
  );

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [students, attendance, assignments, results] =
        await Promise.all([
          authorizedRequest("/students"),
          authorizedRequest("/attendance"),
          authorizedRequest("/assignments"),
          authorizedRequest("/results"),
        ]);

      setRecords({
        students: students.data.students || [],
        attendance: attendance.data.attendance || [],
        assignments: assignments.data.assignments || [],
        results: results.data.results || [],
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not load academic records. Check whether the backend is running."
      );

      if ([401, 403].includes(err.response?.status)) {
        setLogoutConfirm(false);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      }
    } finally {
      setLoading(false);
    }
  }, [authorizedRequest, navigate]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  // Logout happens only after confirmation.
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setLogoutConfirm(false);
    navigate("/login", { replace: true });
  };

  const openForm = (section) => {
    setEditingStudentId(null);
    setActiveSection(section);
    setForm({ ...defaultForms[section] });
    setError("");
    setNotice("");
    setModalOpen(true);
  };

  const editStudent = (student) => {
    setActiveSection("students");
    setEditingStudentId(student._id);

    setForm({
      ...defaultForms.students,
      name: student.name || "",
      rollNumber: student.rollNumber || "",
      registrationNumber: student.registrationNumber || "",
      course: student.course || "",
      department: student.department || "",
      email: student.email || "",
    });

    setError("");
    setNotice("");
    setModalOpen(true);
  };

  const changeField = (event) => {
    const { name, value } = event.target;

    if (name === "rollNumber" && activeSection !== "students") {
      const match = records.students.find(
        (student) =>
          student.rollNumber?.trim().toLowerCase() ===
          value.trim().toLowerCase()
      );

      setForm((previous) => ({
        ...previous,
        rollNumber: value,
        studentName: match?.name || "",
        registrationNumber: match?.registrationNumber || "",
        course: match?.course || "",
        department: match?.department || "",
      }));

      return;
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const saveRecord = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    const isEditing =
      activeSection === "students" && Boolean(editingStudentId);

    const routes = {
      students: "/students",
      attendance: "/attendance",
      assignments: "/assignments",
      results: "/results",
    };

    const route = isEditing
      ? `/students/${editingStudentId}`
      : routes[activeSection];

    // Explicitly send semester as a number for academic records.
    const payload = { ...form };

    if (["attendance", "assignments", "results"].includes(activeSection)) {
      payload.semester = Number(form.semester);
    }

    if (activeSection === "results") {
      payload.marks = Number(form.marks);
      payload.maxMarks = Number(form.maxMarks);

      if (
        !Number.isFinite(payload.marks) ||
        !Number.isFinite(payload.maxMarks) ||
        payload.marks < 0 ||
        payload.maxMarks <= 0 ||
        payload.marks > payload.maxMarks
      ) {
        setError("Marks must be between 0 and maximum marks.");
        setSaving(false);
        return;
      }
    }

    try {
      const response = await authorizedRequest(route, {
        method: isEditing ? "PUT" : "POST",
        data: payload,
      });

      if (activeSection === "students" && !isEditing) {
        setLastStudentCredentials({
          rollNumber: form.rollNumber,
          password: form.password,
          name: form.name,
        });
      } else if (activeSection === "students") {
        setLastStudentCredentials(null);
      }

      setModalOpen(false);
      setNotice(response.data.message || "Saved successfully.");

      await loadRecords();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not save this record. Please check the fields and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredStudents = records.students.filter((student) =>
    `${student.name} ${student.rollNumber} ${student.registrationNumber} ${student.course} ${student.department}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const pageInfo = titles[activeSection];

  const semesterField = (
    <Field
      label="Semester"
      name="semester"
      value={form.semester}
      onChange={changeField}
      options={semesters}
    />
  );

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a
          className="admin-brand"
          href="/admin"
          onClick={(event) => {
            event.preventDefault();
            setActiveSection("overview");
            setNotice("");
            setError("");
          }}
        >
          <span className="brand-mark">S</span>
          <span className="brand-copy">
            <strong>Smart Student</strong>
            <small>ACADEMIC PORTAL</small>
          </span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="admin-nav" aria-label="Admin dashboard">
          {navItems.map((item) => (
            <button
              className={`admin-nav-item ${
                activeSection === item.id ? "is-active" : ""
              }`}
              key={item.id}
              onClick={() => {
                setActiveSection(item.id);
                setNotice("");
                setError("");
              }}
              type="button"
            >
              <Icon>{item.icon}</Icon>
              <span>{item.label}</span>
              {item.id === "overview" && <span className="nav-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="support-card">
            <span className="support-sparkle">✦</span>
            <strong>Academic workspace</strong>
            <p>Manage student profiles and academic records.</p>
            <button type="button" onClick={() => openForm("students")}>
              Add a student <span>↗</span>
            </button>
          </div>

          <button
            type="button"
            className="profile-button"
            onClick={() => setLogoutConfirm(true)}
            title="Log out"
          >
            <span className="avatar">
              {firstName.charAt(0).toUpperCase()}
            </span>
            <span className="profile-copy">
              <strong>{user.name || "Administrator"}</strong>
              <small>Administrator · Log out</small>
            </span>
            <span className="profile-menu">⋯</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <b>/</b>
            <strong>
              {navItems.find((item) => item.id === activeSection)?.label}
            </strong>
          </div>

          <div className="topbar-actions">
            <span className="today-label">Academic workspace</span>
            <button
              className="top-avatar"
              type="button"
              onClick={() => setLogoutConfirm(true)}
              title="Log out"
            >
              {firstName.charAt(0).toUpperCase()}
            </button>
          </div>
        </header>

        <div
          className={`dashboard-content ${
            activeSection !== "overview" ? "records-page" : ""
          }`}
        >
          {activeSection === "overview" ? (
            <>
              <section className="welcome-row">
                <div>
                  <div className="eyebrow">
                    <span className="eyebrow-line" />
                    ADMIN OVERVIEW
                  </div>
                  <h1>
                    Good day, {firstName}
                    <span className="wave"> ✦</span>
                  </h1>
                  <p className="welcome-subtitle">
                    Manage students and academic records from one workspace.
                  </p>
                </div>

                <div className="welcome-date">
                  <span className="date-icon">▦</span>
                  <span>
                    <small>YOUR ROLE</small>
                    <strong>Administrator</strong>
                  </span>
                </div>
              </section>

              <section className="hero-banner">
                <div className="hero-orb orb-one" />
                <div className="hero-orb orb-two" />

                <div className="hero-copy">
                  <span className="hero-kicker">YOUR CAMPUS, IN SYNC</span>
                  <h2>
                    Everything starts
                    <br />
                    with a great overview.
                  </h2>
                  <p>
                    Add students, record attendance, create assignments and
                    enter results.
                  </p>
                  <button
                    type="button"
                    className="hero-button"
                    onClick={() => openForm("students")}
                  >
                    Add a student <span>→</span>
                  </button>
                </div>

                <div className="hero-art" aria-hidden="true">
                  <div className="art-sun" />
                  <div className="art-card art-card-back">
                    <i />
                    <i />
                    <i />
                  </div>
                  <div className="art-card art-card-front">
                    <div className="art-card-top">
                      <span>✦</span>
                      <i />
                    </div>
                    <div className="art-chart">
                      <b />
                      <b />
                      <b />
                      <b />
                      <b />
                      <b />
                      <b />
                    </div>
                    <div className="art-card-foot">
                      <span />
                      <span />
                    </div>
                  </div>
                  <div className="art-float">✦</div>
                </div>
              </section>

              {notice && (
                <div className="notice-banner">
                  <span>✓</span>
                  {notice}
                  {lastStudentCredentials && (
                    <span className="credential-note">
                      Student login:{" "}
                      <b>{lastStudentCredentials.rollNumber}</b> /{" "}
                      <b>{lastStudentCredentials.password}</b> (shown once)
                    </span>
                  )}
                </div>
              )}

              {error && (
                <div className="error-banner">
                  {error}
                  <button type="button" onClick={loadRecords}>
                    Retry
                  </button>
                </div>
              )}

              <section className="section-heading">
                <div>
                  <h2>Academic snapshot</h2>
                  <p>Counts from records saved in your database.</p>
                </div>
                <button
                  type="button"
                  className="refresh-button"
                  onClick={loadRecords}
                  disabled={loading}
                >
                  {loading ? "Loading…" : "↻ Refresh"}
                </button>
              </section>

              <section className="stats-grid">
                {[
                  ["♙", "PEOPLE", records.students.length, "Total students", "lavender", "students"],
                  ["◷", "DAILY TRACKING", records.attendance.length, "Attendance records", "mint", "attendance"],
                  ["▤", "COURSEWORK", records.assignments.length, "Assignments", "peach", "assignments"],
                  ["✧", "ACADEMIC HEALTH", records.results.length, "Results entered", "blue", "results"],
                ].map(([icon, label, value, title, color, section]) => (
                  <button
                    type="button"
                    className="stat-card stat-card-button"
                    key={title}
                    onClick={() => setActiveSection(section)}
                  >
                    <div className="stat-top">
                      <span className={`stat-icon ${color}`}>{icon}</span>
                      <span className="stat-caption">{label}</span>
                    </div>
                    <strong className="stat-value">
                      {loading ? "…" : value}
                    </strong>
                    <span className="stat-title">{title}</span>
                    <div className="stat-foot">
                      <span>Open {section} records</span>
                      <span className="stat-arrow">↗</span>
                    </div>
                  </button>
                ))}
              </section>

              <section className="lower-grid">
                <article className="panel activity-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Recently added students</h3>
                      <p>Latest student accounts</p>
                    </div>
                    <button
                      className="text-action"
                      type="button"
                      onClick={() => setActiveSection("students")}
                    >
                      View all →
                    </button>
                  </div>

                  {records.students.length ? (
                    <StudentTable
                      students={records.students.slice(0, 5)}
                      compact
                    />
                  ) : (
                    <EmptyState
                      title="No students added yet"
                      text="Add a student to see their record here."
                    />
                  )}
                </article>

                <article className="panel quick-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Quick add</h3>
                      <p>Create a new academic record</p>
                    </div>
                    <span className="quick-spark">✦</span>
                  </div>

                  <div className="quick-list">
                    {navItems.slice(1).map((item) => (
                      <button
                        type="button"
                        className="quick-link"
                        key={item.id}
                        onClick={() => openForm(item.id)}
                      >
                        <span className="quick-icon">{item.icon}</span>
                        <span className="quick-copy">
                          <strong>{titles[item.id].button}</strong>
                          <small>{titles[item.id].description}</small>
                        </span>
                        <span className="quick-chevron">＋</span>
                      </button>
                    ))}
                  </div>
                </article>
              </section>

              <footer className="dashboard-footer">
                <span>Smart Student · Academic Management System</span>
                <span>Records are saved to MongoDB ✦</span>
              </footer>
            </>
          ) : (
            <>
              <section className="welcome-row page-welcome">
                <div>
                  <div className="eyebrow">
                    <span className="eyebrow-line" />
                    ACADEMIC RECORDS
                  </div>
                  <h1>{pageInfo.title}</h1>
                  <p className="welcome-subtitle">{pageInfo.description}</p>
                </div>

                <button
                  type="button"
                  className="primary-action"
                  onClick={() => openForm(activeSection)}
                >
                  ＋ {pageInfo.button}
                </button>
              </section>

              {notice && (
                <div className="notice-banner">
                  <span>✓</span>
                  {notice}
                  {lastStudentCredentials && activeSection === "students" && (
                    <span className="credential-note">
                      Login: <b>{lastStudentCredentials.rollNumber}</b> /{" "}
                      <b>{lastStudentCredentials.password}</b>
                    </span>
                  )}
                </div>
              )}

              {error && (
                <div className="error-banner">
                  {error}
                  <button type="button" onClick={loadRecords}>
                    Retry
                  </button>
                </div>
              )}

              {activeSection === "students" ? (
                <section className="panel records-panel">
                  <div className="records-toolbar">
                    <div>
                      <h2>
                        All students{" "}
                        <span className="count-badge">
                          {records.students.length}
                        </span>
                      </h2>
                      <p>Student details and roll-number login accounts</p>
                    </div>
                    <input
                      className="search-input"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search students…"
                    />
                  </div>

                  {loading ? (
                    <LoadingState />
                  ) : filteredStudents.length ? (
                    <StudentTable
                      students={filteredStudents}
                      onEdit={editStudent}
                    />
                  ) : (
                    <EmptyState
                      title={
                        search
                          ? "No students match your search"
                          : "No students added yet"
                      }
                      text="Try another search or add a student."
                    />
                  )}
                </section>
              ) : activeSection === "attendance" ? (
                <RecordTable
                  title="Attendance records"
                  count={records.attendance.length}
                  loading={loading}
                  rows={records.attendance}
                  columns={[
                    ["Student", (row) => <IdentityCell name={row.studentName} roll={row.rollNumber} />],
                    ["Semester", (row) => row.semester ? `Semester ${row.semester}` : "Not assigned"],
                    ["Registration no.", (row) => row.registrationNumber],
                    ["Course / department", (row) => <>{row.course}<small className="cell-sub">{row.department}</small></>],
                    ["Date", (row) => dateLabel(row.date)],
                    ["Status", (row) => <StatusPill value={row.status} />],
                  ]}
                  emptyText="No attendance recorded yet."
                />
              ) : activeSection === "assignments" ? (
                <RecordTable
                  title="Assignments"
                  count={records.assignments.length}
                  loading={loading}
                  rows={records.assignments}
                  columns={[
                    ["Assignment", (row) => <><strong>{row.title}</strong><small className="cell-sub">{row.description || "Coursework"}</small></>],
                    ["Student", (row) => <IdentityCell name={row.studentName} roll={row.rollNumber} />],
                    ["Semester", (row) => row.semester ? `Semester ${row.semester}` : "Not assigned"],
                    ["Registration no.", (row) => row.registrationNumber],
                    ["Due date", (row) => dateLabel(row.dueDate)],
                    ["Status", (row) => <StatusPill value={row.status} />],
                  ]}
                  emptyText="No assignments added yet."
                />
              ) : (
                <RecordTable
                  title="Results & grades"
                  count={records.results.length}
                  loading={loading}
                  rows={records.results}
                  columns={[
                    ["Student", (row) => <IdentityCell name={row.studentName} roll={row.rollNumber} />],
                    ["Semester", (row) => row.semester ? `Semester ${row.semester}` : "Not assigned"],
                    ["Subject", (row) => row.subject],
                    ["Marks", (row) => <strong>{row.marks} / {row.maxMarks}</strong>],
                    ["Percentage", (row) => `${row.maxMarks ? ((row.marks / row.maxMarks) * 100).toFixed(2) : "0.00"}%`],
                    ["Term / exam", (row) => row.term || "—"],
                  ]}
                  emptyText="No results entered yet."
                />
              )}
            </>
          )}
        </div>
      </main>

      {/* ADD / EDIT RECORD MODAL */}
      {modalOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <section
            className="record-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="form-title"
          >
            <header className="modal-header">
              <div>
                <span className="eyebrow">
                  <span className="eyebrow-line" />
                  {editingStudentId ? "EDIT STUDENT" : "NEW RECORD"}
                </span>
                <h2 id="form-title">
                  {editingStudentId
                    ? "Complete student profile"
                    : titles[activeSection].button}
                </h2>
                <p>Enter the student and academic details below.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => !saving && setModalOpen(false)}
                aria-label="Close"
              >
                ×
              </button>
            </header>

            <form onSubmit={saveRecord} className="record-form">
              {activeSection === "students" ? (
                editingStudentId ? (
                  <div className="form-grid">
                    <Field label="Student name" name="name" value={form.name} onChange={changeField} />
                    <Field label="Roll number" name="rollNumber" value={form.rollNumber} onChange={changeField} readOnly />
                    <Field label="Registration number" name="registrationNumber" value={form.registrationNumber} onChange={changeField} />
                    <Field label="Course" name="course" value={form.course} onChange={changeField} />
                    <Field label="Department" name="department" value={form.department} onChange={changeField} />
                  </div>
                ) : (
                  <div className="form-grid">
                    <Field label="Student name" name="name" value={form.name} onChange={changeField} placeholder="Student name" />
                    <Field label="Roll number" name="rollNumber" value={form.rollNumber} onChange={changeField} placeholder="e.g. CS2026001" />
                    <Field label="Registration number" name="registrationNumber" value={form.registrationNumber} onChange={changeField} placeholder="Registration number" />
                    <Field label="Course" name="course" value={form.course} onChange={changeField} placeholder="e.g. B.Sc IT" />
                    <Field label="Department" name="department" value={form.department} onChange={changeField} placeholder="e.g. Computer Science" />
                    <Field label="Email" name="email" type="email" value={form.email} onChange={changeField} placeholder="student@example.com" />
                    <Field label="Login password" name="password" type="password" value={form.password} onChange={changeField} placeholder="Student login password" />
                  </div>
                )
              ) : (
                <div className="form-grid">
                  <Field label="Roll number" name="rollNumber" value={form.rollNumber} onChange={changeField} placeholder="Enter existing student roll number" />
                  <Field label="Student name" name="studentName" value={form.studentName} onChange={changeField} placeholder="Auto-filled from student record" readOnly />
                  <Field label="Registration number" name="registrationNumber" value={form.registrationNumber} onChange={changeField} readOnly />
                  <Field label="Course" name="course" value={form.course} onChange={changeField} readOnly />
                  <Field label="Department" name="department" value={form.department} onChange={changeField} readOnly />

                  {activeSection === "attendance" && (
                    <>
                      {semesterField}
                      <Field label="Date" name="date" type="date" value={form.date} onChange={changeField} />
                      <Field
                        label="Attendance status"
                        name="status"
                        value={form.status}
                        onChange={changeField}
                        options={[
                          { value: "Present", label: "Present" },
                          { value: "Absent", label: "Absent" },
                          { value: "Late", label: "Late" },
                        ]}
                      />
                      <Field label="Notes" name="notes" value={form.notes} onChange={changeField} required={false} placeholder="Optional note" />
                    </>
                  )}

                  {activeSection === "assignments" && (
                    <>
                      {semesterField}
                      <Field label="Assignment title" name="title" value={form.title} onChange={changeField} placeholder="e.g. Data Structures project" />
                      <Field label="Due date" name="dueDate" type="date" value={form.dueDate} onChange={changeField} />
                      <Field
                        label="Status"
                        name="status"
                        value={form.status}
                        onChange={changeField}
                        options={[
                          { value: "Assigned", label: "Pending / Assigned" },
                          { value: "Submitted", label: "Completed / Submitted" },
                          { value: "Reviewed", label: "Reviewed" },
                        ]}
                      />
                      <Field label="Description" name="description" value={form.description} onChange={changeField} required={false} type="textarea" placeholder="Assignment details" />
                    </>
                  )}

                  {activeSection === "results" && (
                    <>
                      {semesterField}
                      <Field label="Subject" name="subject" value={form.subject} onChange={changeField} placeholder="e.g. Mathematics" />
                      <Field label="Marks scored" name="marks" type="number" min="0" value={form.marks} onChange={changeField} placeholder="e.g. 85" />
                      <Field label="Maximum marks" name="maxMarks" type="number" min="1" value={form.maxMarks} onChange={changeField} placeholder="100" />
                      <Field label="Term / exam" name="term" value={form.term} onChange={changeField} required={false} placeholder="e.g. Semester 1 exam" />
                    </>
                  )}
                </div>
              )}

              {activeSection === "students" && (
                <p className="form-hint">
                  Students log in using their roll number and password.
                </p>
              )}

              {activeSection !== "students" && (
                <p className="form-hint">
                  Enter an existing student roll number. Student details will
                  auto-fill when the roll number matches a saved student.
                </p>
              )}

              {error && <div className="form-error">{error}</div>}

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => !saving && setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-action"
                  disabled={saving}
                >
                  {saving
                    ? "Saving…"
                    : `Save ${
                        activeSection === "students"
                          ? "student"
                          : activeSection === "attendance"
                          ? "attendance"
                          : activeSection === "assignments"
                          ? "assignment"
                          : "result"
                      }`}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* LOGOUT CONFIRMATION */}
      {logoutConfirm && (
        <div
          className="modal-backdrop logout-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setLogoutConfirm(false);
            }
          }}
        >
          <section
            className="record-modal logout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
          >
            <header className="modal-header">
              <div>
                <span className="eyebrow">
                  <span className="eyebrow-line" />
                  CONFIRMATION
                </span>
                <h2 id="logout-title">Are you sure you want to log out?</h2>
                <p>You will return to the login page.</p>
              </div>
            </header>

            <div className="form-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={() => setLogoutConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-action"
                onClick={logout}
              >
                Logout
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

