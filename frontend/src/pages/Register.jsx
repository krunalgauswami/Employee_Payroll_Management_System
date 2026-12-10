import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import '../styles/login.css';

const IconUser = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const IconMail = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
);

const IconLock = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="11" width="18" height="11" rx="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const IconEye = ({ open }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    {open ? (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ) : (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </>
    )}
  </svg>
);

const IconShield = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-1 15l-4-4 1.41-1.41L11 13.17l4.59-4.58L17 10l-6 6z" />
  </svg>
);

const FeatureIconUsers = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const FeatureIconDoc = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="9" y1="15" x2="15" y2="15" />
  </svg>
);

const FeatureIconChart = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

const FeatureIconShield = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

const BrandLogo = () => (
  <svg viewBox="0 0 60 60" width="44" height="44">
    <defs>
      <linearGradient id="blueG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1e88e5" />
        <stop offset="100%" stopColor="#1565c0" />
      </linearGradient>
      <linearGradient id="greenG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#43a047" />
        <stop offset="100%" stopColor="#2e7d32" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="16" r="8" fill="url(#blueG)" />
    <circle cx="42" cy="16" r="8" fill="url(#blueG)" />
    <path d="M22 30 Q30 24 38 30 L38 34 Q30 28 22 34 Z" fill="url(#greenG)" />
    <path d="M8 52 C8 40 20 34 30 34 C40 34 52 40 52 52 L44 52 C44 44 38 40 30 40 C22 40 16 44 16 52 Z" fill="url(#greenG)" />
  </svg>
);

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'admin',
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email';
    if (form.phone && !/^[0-9+\-\s()]{6,20}$/.test(form.phone))
      e.phone = 'Invalid phone number';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'Min 6 characters';
    if (form.confirmPassword !== form.password)
      e.confirmPassword = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: '' });
    setServerError('');
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    setSuccess('');
    if (!validate()) return;

    setLoading(true);
    try {
      // Try to register
      await api.post('/auth/register', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone || null,
        password: form.password,
        role: form.role,
      });

      setSuccess('✅ Account created successfully! Redirecting to login...');

      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 1500);
    } catch (err) {
      setServerError(
        err.response?.data?.errors?.[0]?.msg ||
          err.response?.data?.message ||
          'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pf-login-page">
      {/* LEFT PANEL */}
      <div className="pf-left">
        <div className="pf-brand">
          <BrandLogo />
          <div className="pf-brand-text">
            <h1>PayFlow <span>ERP</span></h1>
            <p>Payroll Management System</p>
          </div>
        </div>

        <div className="pf-hero">
          <h2>Create Your<br /><span>Account.</span></h2>
          <p className="pf-subtitle">Get started in just a minute.</p>
        </div>

        <ul className="pf-features">
          <li><span className="pf-feat-icon"><FeatureIconUsers /></span>Automate Payroll</li>
          <li><span className="pf-feat-icon"><FeatureIconDoc /></span>Manage Employees</li>
          <li><span className="pf-feat-icon"><FeatureIconChart /></span>Generate Reports</li>
          <li><span className="pf-feat-icon"><FeatureIconShield /></span>Ensure Tax Compliance</li>
        </ul>
        <div className="pf-wave" aria-hidden="true"></div>
      </div>

      {/* RIGHT PANEL */}
      <div className="pf-right">
        <div className="pf-card">
          <h3 className="pf-card-title">Create <span>Account</span></h3>
          <p className="pf-card-sub">Fill the details to register as Admin</p>

          {serverError && <div className="pf-alert">{serverError}</div>}
          {success && <div className="pf-alert success">{success}</div>}

          <form onSubmit={handleSubmit} noValidate>
            {/* Name */}
            <div className={`pf-input-group ${errors.name ? 'has-error' : ''}`}>
              <span className="pf-icon"><IconUser /></span>
              <input
                type="text"
                name="name"
                placeholder="Full Name"
                value={form.name}
                onChange={onChange}
                autoComplete="name"
              />
            </div>
            {errors.name && <small className="pf-err">{errors.name}</small>}

            {/* Email */}
            <div className={`pf-input-group ${errors.email ? 'has-error' : ''}`}>
              <span className="pf-icon"><IconMail /></span>
              <input
                type="email"
                name="email"
                placeholder="Email Address"
                value={form.email}
                onChange={onChange}
                autoComplete="email"
              />
            </div>
            {errors.email && <small className="pf-err">{errors.email}</small>}

            {/* Phone */}
            <div className={`pf-input-group ${errors.phone ? 'has-error' : ''}`}>
              <span className="pf-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              </span>
              <input
                type="text"
                name="phone"
                placeholder="Phone (optional)"
                value={form.phone}
                onChange={onChange}
                autoComplete="tel"
              />
            </div>
            {errors.phone && <small className="pf-err">{errors.phone}</small>}

            {/* Password */}
            <div className={`pf-input-group ${errors.password ? 'has-error' : ''}`}>
              <span className="pf-icon"><IconLock /></span>
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Password"
                value={form.password}
                onChange={onChange}
                autoComplete="new-password"
              />
              <button type="button" className="pf-eye" onClick={() => setShowPassword((s) => !s)}>
                <IconEye open={showPassword} />
              </button>
            </div>
            {errors.password && <small className="pf-err">{errors.password}</small>}

            {/* Confirm Password */}
            <div className={`pf-input-group ${errors.confirmPassword ? 'has-error' : ''}`}>
              <span className="pf-icon"><IconLock /></span>
              <input
                type={showConfirm ? 'text' : 'password'}
                name="confirmPassword"
                placeholder="Confirm Password"
                value={form.confirmPassword}
                onChange={onChange}
                autoComplete="new-password"
              />
              <button type="button" className="pf-eye" onClick={() => setShowConfirm((s) => !s)}>
                <IconEye open={showConfirm} />
              </button>
            </div>
            {errors.confirmPassword && <small className="pf-err">{errors.confirmPassword}</small>}

            <button type="submit" className="pf-btn" disabled={loading} style={{ marginTop: 14 }}>
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <div className="pf-footer" style={{ marginTop: 20 }}>
            <span>Already have an account?</span>
            <Link to="/login" className="pf-forgot" style={{ marginLeft: 4 }}>
              Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}