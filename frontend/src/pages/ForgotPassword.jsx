import { useState } from 'react';
import { Link } from 'react-router-dom';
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

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [devLink, setDevLink] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setDevLink('');

    if (!email.trim()) { setError('Email is required'); return; }
    if (!/^\S+@\S+\.\S+$/.test(email)) { setError('Enter a valid email'); return; }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSuccess(data.message || 'Reset link sent!');
      if (data.devResetLink) setDevLink(data.devResetLink);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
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
          <h2>Reset Your<br /><span>Password.</span></h2>
          <p className="pf-subtitle">We'll send you a secure reset link.</p>
        </div>
        <div className="pf-wave"></div>
      </div>

      <div className="pf-right">
        <div className="pf-card">
          <h3 className="pf-card-title">Forgot <span>Password?</span></h3>
          <p className="pf-card-sub">Enter your registered email and we'll send a reset link.</p>

          {error && <div className="pf-alert">{error}</div>}
          {success && (
            <div className="pf-alert success">
              {success}
              {devLink && (
                <div style={{ marginTop: 10, fontSize: 12, wordBreak: 'break-all' }}>
                  <strong>Dev link:</strong>{' '}
                  <a href={devLink} style={{ color: '#1e6ce0' }}>{devLink}</a>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className={`pf-input-group ${error ? 'has-error' : ''}`}>
              <span className="pf-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
              </span>
              <input
                type="email"
                placeholder="Email / Username"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
              />
            </div>

            <button type="submit" className="pf-btn" disabled={loading} style={{ marginTop: 20 }}>
              {loading ? 'Sending…' : 'Send Reset Link'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <Link to="/login" className="pf-forgot">← Back to Login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}