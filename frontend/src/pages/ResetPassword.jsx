import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import '../styles/login.css';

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

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.password) e.password = 'Password required';
    else if (form.password.length < 6) e.password = 'Min 6 characters';
    if (form.confirm !== form.password) e.confirm = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;

    setLoading(true);
    try {
      await api.post(`/auth/reset-password/${token}`, { password: form.password });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setServerError(err.response?.data?.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pf-login-page">
      <div className="pf-left">
        <div className="pf-brand">
          <BrandLogo />
          <div className="pf-brand-text">
            <h1>PayFlow <span>ERP</span></h1>
            <p>Payroll Management System</p>
          </div>
        </div>
        <div className="pf-hero">
          <h2>Set New<br /><span>Password.</span></h2>
          <p className="pf-subtitle">Choose a strong password.</p>
        </div>
        <div className="pf-wave"></div>
      </div>

      <div className="pf-right">
        <div className="pf-card">
          <h3 className="pf-card-title">Reset <span>Password</span></h3>
          <p className="pf-card-sub">Enter your new password below.</p>

          {serverError && <div className="pf-alert">{serverError}</div>}
          {success && <div className="pf-alert success">✅ Password reset! Redirecting to login...</div>}

          {!success && (
            <form onSubmit={handleSubmit} noValidate>
              <div className={`pf-input-group ${errors.password ? 'has-error' : ''}`}>
                <span className="pf-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  type="password"
                  placeholder="New Password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              {errors.password && <small className="pf-err">{errors.password}</small>}

              <div className={`pf-input-group ${errors.confirm ? 'has-error' : ''}`} style={{ marginTop: 12 }}>
                <span className="pf-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  type="password"
                  placeholder="Confirm Password"
                  value={form.confirm}
                  onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                />
              </div>
              {errors.confirm && <small className="pf-err">{errors.confirm}</small>}

              <button type="submit" className="pf-btn" disabled={loading} style={{ marginTop: 20 }}>
                {loading ? 'Resetting…' : 'Reset Password'}
              </button>
            </form>
          )}

          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <Link to="/login" className="pf-forgot">← Back to Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}