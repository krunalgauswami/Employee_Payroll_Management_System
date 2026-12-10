// src/components/NotificationDropdown.jsx
import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import './NotificationDropdown.css';

const READ_KEY = 'payroll_read_notifications';

const getReadIds = () => {
  try {
    const raw = localStorage.getItem(READ_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveReadIds = (ids) => {
  try {
    localStorage.setItem(READ_KEY, JSON.stringify(ids));
  } catch {}
};

export default function NotificationDropdown({ onClose }) {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const dropdownRef = useRef(null);

  /* ============ LOAD NOTIFICATIONS ============ */
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/notifications');
        const readIds = getReadIds();

        const merged = (data.data || []).map((n) => ({
          ...n,
          read: readIds.includes(n.id) || n.read === true,
        }));

        setNotifications(merged);
      } catch (err) {
        console.error('Notification load error:', err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  /* ============ CLICK OUTSIDE TO CLOSE ============ */
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  /* ============ MARK ALL READ ============ */
  const markAllRead = () => {
    const readIds = getReadIds();
    notifications.forEach((n) => {
      if (!readIds.includes(n.id)) readIds.push(n.id);
    });
    saveReadIds(readIds);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  /* ============ HANDLE CLICK ============ */
  const handleClick = (n) => {
    const readIds = getReadIds();
    if (!readIds.includes(n.id)) {
      readIds.push(n.id);
      saveReadIds(readIds);
    }

    setNotifications((prev) =>
      prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
    );

    if (n.link) {
      navigate(n.link);
      onClose();
    }
  };

  /* ============ VIEW ALL ============ */
  const viewAll = () => {
    navigate('/admin/notifications');
    onClose();
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const topNotifications = notifications.slice(0, 5);

  return (
    <div className="notif-dropdown" ref={dropdownRef}>
      {/* Header */}
      <div className="notif-dropdown-header">
        <h4>Notifications</h4>
        {unreadCount > 0 && (
          <button className="notif-mark-all" onClick={markAllRead}>
            Mark all read
          </button>
        )}
      </div>

      {/* Body */}
      <div className="notif-dropdown-body">
        {loading ? (
          <div className="notif-empty">Loading...</div>
        ) : topNotifications.length === 0 ? (
          <div className="notif-empty">
            <div style={{ fontSize: '2rem', marginBottom: 8 }}>🔔</div>
            <div>No notifications</div>
          </div>
        ) : (
          topNotifications.map((n) => (
            <div
              key={n.id}
              className={`notif-dropdown-item ${!n.read ? 'unread' : ''}`}
              onClick={() => handleClick(n)}
            >
              <div className={`notif-dropdown-icon notif-${n.type || 'info'}`}>
                {n.type === 'success' && '✅'}
                {n.type === 'warning' && '⚠️'}
                {n.type === 'info' && 'ℹ️'}
                {n.type === 'error' && '❌'}
              </div>
              <div className="notif-dropdown-content">
                <div className="notif-dropdown-title">{n.title}</div>
                <div className="notif-dropdown-msg">{n.message}</div>
                <div className="notif-dropdown-time">{n.time}</div>
              </div>
              {!n.read && <div className="notif-dropdown-dot"></div>}
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="notif-dropdown-footer">
        <button className="notif-view-all" onClick={viewAll}>
          View all notifications →
        </button>
      </div>
    </div>
  );
}