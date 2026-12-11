import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/Register.css";

const API_URL = "http://localhost:5000/api/auth";

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ name: "", rollNumber: "", registrationNumber: "", course: "", department: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => setFormData((previous) => ({ ...previous, [event.target.name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (formData.password !== formData.confirmPassword) return setError("Passwords do not match.");
    if (formData.password.length < 6) return setError("Password must be at least 6 characters.");
    setLoading(true);
    try {
      await axios.post(`${API_URL}/register`, {
        name: formData.name.trim(),
        rollNumber: formData.rollNumber.trim(),
        registrationNumber: formData.registrationNumber.trim(),
        course: formData.course.trim(),
        department: formData.department.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      });
      navigate("/login", { state: { registrationSuccess: true } });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="register-page">
      <section className="register-card">
        <header className="register-header">
          <div className="logo-circle">🎓</div>
          <span className="register-kicker">SMART STUDENT PORTAL</span>
          <h1>Create your account</h1>
          <p>Your academic details and courses, all in one place.</p>
        </header>

        <form onSubmit={handleSubmit} className="register-form">
          <div className="register-section-title">STUDENT PROFILE</div>
          <div className="register-grid">
            <div className="input-group"><label htmlFor="name">Student name</label><input id="name" name="name" autoComplete="name" placeholder="Full name" value={formData.name} onChange={handleChange} required /></div>
            <div className="input-group"><label htmlFor="rollNumber">Roll number</label><input id="rollNumber" name="rollNumber" placeholder="e.g. CS2026001" value={formData.rollNumber} onChange={handleChange} required /></div>
            <div className="input-group"><label htmlFor="registrationNumber">Registration number</label><input id="registrationNumber" name="registrationNumber" placeholder="e.g. REG-2026-001" value={formData.registrationNumber} onChange={handleChange} required /></div>
            <div className="input-group"><label htmlFor="course">Course</label><input id="course" name="course" placeholder="e.g. B.Tech CSE" value={formData.course} onChange={handleChange} required /></div>
            <div className="input-group"><label htmlFor="department">Department</label><input id="department" name="department" placeholder="e.g. Computer Science" value={formData.department} onChange={handleChange} required /></div>
            <div className="input-group"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={formData.email} onChange={handleChange} required /></div>
          </div>

          <div className="register-section-title account-title">LOGIN DETAILS</div>
          <div className="register-grid">
            <div className="input-group"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="new-password" placeholder="At least 6 characters" minLength={6} value={formData.password} onChange={handleChange} required /></div>
            <div className="input-group"><label htmlFor="confirmPassword">Confirm password</label><input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" placeholder="Enter it again" minLength={6} value={formData.confirmPassword} onChange={handleChange} required /></div>
          </div>

          {error && <div className="error-message" role="alert">{error}</div>}
          <button className="register-button" type="submit" disabled={loading}>{loading ? "Creating your account…" : "Create student account  →"}</button>
        </form>

        <div className="login-link">Already registered? <Link to="/login">Sign in</Link></div>
      </section>
    </main>
  );
}
