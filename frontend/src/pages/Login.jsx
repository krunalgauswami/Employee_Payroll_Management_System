import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import '../styles/login.css';

/* ---------- SVG Icons ---------- */
const IconUser = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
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

const IconLogin = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
    <polyline points="10 17 15 12 10 7" />
    <line x1="15" y1="12" x2="3" y2="12" />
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

/* ============================================================
   LOGIN COMPONENT
   ============================================================ */
export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google) {
        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
          callback: handleGoogleResponse,
        });
        const container = document.getElementById('google-btn-container');
        if (container) {
          window.google.accounts.id.renderButton(container, {
            theme: 'outline',
            size: 'large',
            width: 380,
            text: 'continue_with',
          });
        }
      }
    };
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const handleGoogleResponse = async (response) => {
    try {
      setLoading(true);
      setServerError('');
      const { data } = await api.post('/auth/google', {
        credential: response.credential,
      });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      window.location.href =
        data.user.role === 'employee' ? '/employee/dashboard' : '/admin/dashboard';
    } catch (err) {
      setServerError(err.response?.data?.message || 'Google login failed');
    } finally {
      setLoading(false);
    }
  };

  const validate = () => {
    const e = {};
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'Min 6 characters';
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
    if (!validate()) return;

    setLoading(true);
    try {
      const user = await login(form.email.trim(), form.password);

      if (user.role === 'admin' || user.role === 'hr') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/employee/dashboard', { replace: true });
      }
    } catch (err) {
      setServerError(
        err.response?.data?.errors?.[0]?.msg ||
          err.response?.data?.message ||
          'Login failed. Please try again.'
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
          <h2>Your Payroll,<br /><span>Our Priority.</span></h2>
          <p className="pf-subtitle">Efficient. Accurate. Compliant.</p>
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
          <h3 className="pf-card-title">Login to <span>PayFlow ERP</span></h3>
          <p className="pf-card-sub">Access your dashboard and manage payroll with ease.</p>

          {serverError && <div className="pf-alert">{serverError}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className={`pf-input-group ${errors.email ? 'has-error' : ''}`}>
              <span className="pf-icon"><IconUser /></span>
              <input
                type="email"
                name="email"
                placeholder="Email"
                value={form.email}
                onChange={onChange}
                autoComplete="email"
              />
            </div>
            {errors.email && <small className="pf-err">{errors.email}</small>}

            <div className={`pf-input-group ${errors.password ? 'has-error' : ''}`}>
              <span className="pf-icon"><IconLock /></span>
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Password"
                value={form.password}
                onChange={onChange}
                autoComplete="current-password"
              />
              <button type="button" className="pf-eye" onClick={() => setShowPassword((s) => !s)}>
                <IconEye open={showPassword} />
              </button>
            </div>
            {errors.password && <small className="pf-err">{errors.password}</small>}

            <div className="pf-row">
              <label className="pf-checkbox">
                <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
                <span className="pf-box"></span>
                Remember me
              </label>
              <Link to="/forgot-password" className="pf-forgot">Forgot Password?</Link>
            </div>

            <button type="submit" className="pf-btn" disabled={loading}>
              <IconLogin />
              {loading ? 'Logging in…' : 'Login'}
            </button>

            <div className="pf-divider"><span>Or continue with</span></div>

            <div id="google-btn-container" style={{ display: 'flex', justifyContent: 'center', minHeight: 50 }}></div>
          </form>
              {/* Sign Up Link */}
<div style={{
  textAlign: 'center',
  marginTop: 20,
  paddingTop: 18,
  borderTop: '1px solid #e2e8f0',
  fontSize: '1.0rem',
  color: '#64748b',
}}>
  Don't have an account?{' '}
  <Link 
    to="/register" 
    style={{ 
      color: '#1e6ce0', 
      fontWeight: 700, 
      textDecoration: 'none',
      marginLeft: 4,
    }}
  >
    Create Account
  </Link>
</div>
          <div className="pf-footer">
            <IconShield />
            <span>Secure</span>
            <span className="pf-dot">•</span>
            <span>Trusted</span>
            <span className="pf-dot">•</span>
            <span>Always with you</span>
          </div>

      
        </div>
      </div>
    </div>
  );
}