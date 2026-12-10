import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { IconUser, IconLogout } from '../../components/icons';
import api from '../../api/axios';
import '../../styles/admin-crud.css';

/* ============================================================
   PHOTO URL HELPER — Always return full URL
   ============================================================ */
const getFullPhotoUrl = (photo) => {
  if (!photo) return '';
  if (photo.startsWith('http://') || photo.startsWith('https://')) return photo;
  if (photo.startsWith('data:image')) return photo;
  const backendBase = (api.defaults.baseURL || 'http://localhost:5000/api').replace('/api', '');
  const cleanPath = photo.startsWith('/') ? photo : `/${photo}`;
  return `${backendBase}${cleanPath}`;
};

export default function Profile() {
  const { user: authUser, logout, updateUser } = useAuth();

  const [user, setUser] = useState(authUser);
  const [form, setForm] = useState({ name: '', phone: '' });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [imageError, setImageError] = useState(false);

  const fileInputRef = useRef(null);

  /* Load profile on mount */
  useEffect(() => {
    loadProfile();
  }, []);

  /* Sync user with AuthContext */
  useEffect(() => {
    if (authUser) {
      setUser((u) => ({ ...u, ...authUser }));
    }
  }, [authUser]);

  const loadProfile = async () => {
    try {
      const { data } = await api.get('/users/profile');
      setUser(data.user);
      setForm({
        name: data.user.name || '',
        phone: data.user.phone || '',
      });
    } catch (err) {
      console.error('Load profile error:', err);
    }
  };

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 4000);
  };

  /* ============================================================
     PHOTO UPLOAD — 10MB limit
     ============================================================ */
  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      showMsg('error', 'Photo must be less than 10MB');
      return;
    }

    if (!/image\/(jpeg|jpg|png|webp|gif)/i.test(file.type)) {
      showMsg('error', 'Only image files allowed');
      return;
    }

    /* Preview immediately */
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageError(false);
      setUser((u) => ({ ...u, photo: ev.target.result }));
    };
    reader.readAsDataURL(file);

    /* Upload to server */
    (async () => {
      setUploading(true);
      try {
        const formData = new FormData();
        formData.append('photo', file);

        const { data } = await api.post('/users/upload-photo', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        const fullUrl = getFullPhotoUrl(data.photo);
        console.log('🔵 Photo uploaded:', fullUrl);

        setImageError(false);
        setUser((u) => ({ ...u, photo: fullUrl }));
        showMsg('success', 'Photo updated successfully');

        /* ✅ AuthContext + localStorage update karo (Topbar ma photo dekhaay) */
        updateUser({ photo: fullUrl });
      } catch (err) {
        showMsg('error', err.response?.data?.message || 'Photo upload failed');
      } finally {
        setUploading(false);
      }
    })();
  };

  /* ============================================================
     UPDATE PROFILE
     ============================================================ */
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showMsg('error', 'Name is required');
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.put('/users/profile', form);
      setUser((u) => ({ ...u, ...data.user }));
      showMsg('success', 'Profile updated successfully');

      /* ✅ AuthContext + localStorage update karo */
      updateUser({ name: data.user.name, phone: data.user.phone });
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  /* ============================================================
     CHANGE PASSWORD
     ============================================================ */
  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (!passwords.currentPassword || !passwords.newPassword) {
      showMsg('error', 'Both passwords required');
      return;
    }
    if (passwords.newPassword.length < 6) {
      showMsg('error', 'New password min 6 characters');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      showMsg('error', 'Passwords do not match');
      return;
    }

    setChangingPw(true);
    try {
      await api.put('/users/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      showMsg('success', 'Password changed successfully');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Change failed');
    } finally {
      setChangingPw(false);
    }
  };

  /* ============================================================
     LOGOUT
     ============================================================ */
  const handleLogout = async () => {
    await logout();
    window.location.href = '/login';
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  const roleColor = {
    admin: 'status-paid',
    hr: 'status-pending',
    employee: 'status-danger',
  };

  const hasValidPhoto = user?.photo && !imageError;
  const photoUrl = hasValidPhoto ? getFullPhotoUrl(user.photo) : null;

  return (
    <div className="admin-dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span className="title-icon"><IconUser /></span>
            My Profile
          </h1>
          <p className="page-subtitle">Manage your account information</p>
        </div>
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {/* ============ PHOTO SECTION ============ */}
      <div className="dashboard-card" style={{ marginBottom: 20 }}>
        <div className="emp-photo-preview-section">
          <div className="emp-photo-preview" style={{ position: 'relative' }}>
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={user?.name || 'User'}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={() => {
                  console.log('❌ Image load failed:', photoUrl);
                  setImageError(true);
                }}
              />
            ) : (
              <span>{initials}</span>
            )}

            {uploading && (
              <div className="upload-loading-overlay">
                <div className="spinner-small"></div>
              </div>
            )}
          </div>

          <div className="emp-photo-info">
            <h4 style={{ fontSize: '1.05rem', marginBottom: 6 }}>
              {user?.name || 'User'}
            </h4>
            <p>
              <span className={`status-badge ${roleColor[user?.role] || 'status-pending'}`}>
                {user?.role?.toUpperCase()}
              </span>
            </p>
            <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: 4 }}>
              {user?.email}
            </p>
            <p style={{ color: '#94a3b8', fontSize: '0.75rem', marginTop: 6 }}>
              Max photo size: 10MB
            </p>

            <div className="photo-actions" style={{ marginTop: 12 }}>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                onChange={handlePhotoSelect}
                style={{ display: 'none' }}
              />
              <button
                type="button"
                className="btn-photo-upload"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                {uploading ? 'Uploading...' : photoUrl ? 'Change Photo' : 'Upload Photo'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ============ PROFILE INFO ============ */}
      <div className="dashboard-card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <h3>📋 Account Information</h3>
        </div>
        <form onSubmit={handleUpdateProfile}>
          <div className="form-grid">
            <div className="form-field">
              <label>Full Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Email (read-only)</label>
              <input type="email" value={user?.email || ''} disabled />
            </div>

            <div className="form-field">
              <label>Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9876543210"
              />
            </div>

            <div className="form-field">
              <label>Role</label>
              <input type="text" value={user?.role?.toUpperCase() || ''} disabled />
            </div>
          </div>

          <div style={{ marginTop: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <button type="button" className="btn-secondary" onClick={handleLogout}>
              <IconLogout /> Logout
            </button>
          </div>
        </form>
      </div>

      {/* ============ CHANGE PASSWORD ============ */}
      <div className="dashboard-card">
        <div className="card-header">
          <h3>🔒 Change Password</h3>
        </div>
        <form onSubmit={handleChangePassword}>
          <div className="form-grid">
            <div className="form-field form-field-full">
              <label>Current Password *</label>
              <input
                type="password"
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, currentPassword: e.target.value })
                }
                autoComplete="current-password"
              />
            </div>

            <div className="form-field">
              <label>New Password *</label>
              <input
                type="password"
                value={passwords.newPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, newPassword: e.target.value })
                }
                autoComplete="new-password"
              />
            </div>

            <div className="form-field">
              <label>Confirm Password *</label>
              <input
                type="password"
                value={passwords.confirmPassword}
                onChange={(e) =>
                  setPasswords({ ...passwords, confirmPassword: e.target.value })
                }
                autoComplete="new-password"
              />
            </div>
          </div>

          <div style={{ marginTop: 20 }}>
            <button type="submit" className="btn-primary" disabled={changingPw}>
              {changingPw ? 'Changing...' : 'Change Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}