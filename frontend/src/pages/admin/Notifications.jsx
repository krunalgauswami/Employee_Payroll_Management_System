// src/pages/admin/Notifications.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import { IconBell } from '../../components/icons';
import '../../styles/admin-crud.css';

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

/* ============ NOTIFICATION STYLES ============ */
const typeStyles = {
  success: { bg: '#ecfdf5', border: '#a7f3d0', color: '#047857', icon: '✅' },
  warning: { bg: '#fffbeb', border: '#fde68a', color: '#b45309', icon: '⚠️' },
  info:    { bg: '#eff6ff', border: '#bfdbfe', color: '#1e40af', icon: 'ℹ️' },
  error:   { bg: '#fef2f2', border: '#fecaca', color: '#b91c1c', icon: '❌' },
};

export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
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
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const markAllRead = () => {
    const readIds = getReadIds();
    notifications.forEach((n) => {
      if (!readIds.includes(n.id)) readIds.push(n.id);
    });
    saveReadIds(readIds);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

    // ✅ Badge update કરવા event fire કરો
    window.dispatchEvent(new Event('notifications-updated'));
  };

  const handleClick = (n) => {
    const readIds = getReadIds();
    if (!readIds.includes(n.id)) {
      readIds.push(n.id);
      saveReadIds(readIds);

      // ✅ Badge update
      window.dispatchEvent(new Event('notifications-updated'));
    }

    setNotifications((prev) =>
      prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
    );

    if (n.link) navigate(n.link);
  };

  const filtered =
    filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="admin-dashboard">
      <div style={{ marginBottom: 12 }}>
        <BackButton label="Back" />
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span className="title-icon"><IconBell /></span>
            Notifications
          </h1>
          <p className="page-subtitle">
            All system notifications and alerts
          </p>
        </div>
        {unreadCount > 0 && (
          <button className="btn-primary" onClick={markAllRead}>
            ✓ Mark all read ({unreadCount})
          </button>
        )}
      </div>

      {/* ============ FILTER TABS ============ */}
      <div className="notif-tabs">
        <button
          className={`notif-tab ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All ({notifications.length})
        </button>
        <button
          className={`notif-tab ${filter === 'unread' ? 'active' : ''}`}
          onClick={() => setFilter('unread')}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* ============ NOTIFICATIONS LIST ============ */}
      <div className="dashboard-card">
        <div className="card-header">
          <h3>
            {filter === 'unread' ? 'Unread' : 'All'} Notifications ({filtered.length})
          </h3>
        </div>

        {loading ? (
          <div className="loading-state">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconBell /></div>
            <h3>No notifications</h3>
            <p>{filter === 'unread' ? 'All caught up!' : 'No notifications yet'}</p>
          </div>
        ) : (
          <div className="notif-professional-list">
            {filtered.map((n) => {
              const style = typeStyles[n.type] || typeStyles.info;
              return (
                <div
                  key={n.id}
                  className={`notif-pro-item ${!n.read ? 'unread' : ''}`}
                  onClick={() => handleClick(n)}
                  style={{
                    background: n.read ? '#fff' : style.bg,
                    borderLeft: `4px solid ${n.read ? '#e2e8f0' : style.color}`,
                  }}
                >
                  {/* Icon */}
                  <div
                    className="notif-pro-icon"
                    style={{ background: style.bg, color: style.color }}
                  >
                    {style.icon}
                  </div>

                  {/* Content */}
                  <div className="notif-pro-content">
                    <div className="notif-pro-title">
                      {n.title}
                      {!n.read && <span className="notif-new-tag">NEW</span>}
                    </div>
                    <div className="notif-pro-message">{n.message}</div>
                    <div className="notif-pro-time">🕐 {n.time}</div>
                  </div>

                  {/* Arrow */}
                  {n.link && (
                    <div className="notif-pro-arrow">→</div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}