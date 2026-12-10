import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import NotificationDropdown from './NotificationDropdown';
import {
  IconBell,
  IconMenu,
  IconChevronDown,
  IconUser,
  IconLogout,
  IconSearch,
} from './icons';

const READ_KEY = 'payroll_read_notifications';

const getFullPhotoUrl = (photo) => {
  if (!photo) return '';
  if (photo.startsWith('http://') || photo.startsWith('https://')) return photo;
  if (photo.startsWith('data:image')) return photo;
  const backendBase = (api.defaults.baseURL || 'http://localhost:5000/api').replace('/api', '');
  const cleanPath = photo.startsWith('/') ? photo : `/${photo}`;
  return `${backendBase}${cleanPath}`;
};

export default function Topbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  /* ============ LOAD UNREAD COUNT ============ */
  useEffect(() => {
    const loadUnread = async () => {
      try {
        const { data } = await api.get('/notifications');
        const readIds = JSON.parse(localStorage.getItem(READ_KEY) || '[]');
        const unread = (data.data || []).filter(
          (n) => !readIds.includes(n.id)
        ).length;
        setUnreadCount(unread);
      } catch (err) {
        console.error('Load unread error:', err);
      }
    };

    loadUnread();

    // Listen for updates from Notifications page
    const handleUpdate = () => loadUnread();
    window.addEventListener('notifications-updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener('notifications-updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [notifOpen]);

  /* ============ CLICK OUTSIDE ============ */
  useEffect(() => {
    const handleClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleMyProfile = () => {
    setDropdownOpen(false);
    navigate('/admin/profile');
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  const photoUrl = user?.photo && !photoError ? getFullPhotoUrl(user.photo) : null;

  return (
    <header className="admin-topbar">
      <button
        className="topbar-menu-btn"
        onClick={onToggleSidebar}
        aria-label="Toggle sidebar"
      >
        <IconMenu />
      </button>

      <div className="topbar-search">
        <span className="search-icon">
          <IconSearch />
        </span>
        <input type="text" placeholder="Search employees, payroll..." />
      </div>

      <div className="topbar-right">
        {/* ============ NOTIFICATION BELL ============ */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            className="topbar-icon-btn"
            aria-label="Notifications"
            onClick={() => setNotifOpen((o) => !o)}
          >
            <IconBell />
            {unreadCount > 0 && (
              <span className="notif-bell-badge">{unreadCount}</span>
            )}
          </button>

          {notifOpen && (
            <NotificationDropdown onClose={() => setNotifOpen(false)} />
          )}
        </div>

        {/* ============ USER DROPDOWN ============ */}
        <div className="topbar-user" ref={dropdownRef}>
          <button
            className="user-trigger"
            onClick={() => setDropdownOpen((o) => !o)}
          >
            <div className="user-avatar">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={user?.name || 'User'}
                  onError={() => {
                    console.log('❌ Topbar photo load failed:', photoUrl);
                    setPhotoError(true);
                  }}
                />
              ) : (
                initials
              )}
            </div>

            <div className="user-info">
              <div className="user-name">{user?.name || 'User'}</div>
              <div className="user-role">{user?.role || 'user'}</div>
            </div>
            <IconChevronDown />
          </button>

          {dropdownOpen && (
            <div className="user-dropdown">
              <div className="dropdown-header">
                <div className="dropdown-avatar">
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={user?.name || 'User'}
                      onError={() => setPhotoError(true)}
                    />
                  ) : (
                    initials
                  )}
                </div>
                <div>
                  <div className="dropdown-name">{user?.name}</div>
                  <div className="dropdown-email">{user?.email}</div>
                </div>
              </div>

              <button className="dropdown-item" onClick={handleMyProfile}>
                <IconUser /> My Profile
              </button>
              <button className="dropdown-item danger" onClick={handleLogout}>
                <IconLogout /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}