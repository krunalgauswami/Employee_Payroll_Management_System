import { useEffect, useState, useCallback } from 'react';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import { IconSearch, IconBonus } from '../../components/icons';
import '../../styles/admin-crud.css';

const BONUS_TYPES = ['Festival', 'Performance', 'Annual', 'Referral', 'Other'];

/* ============================================================
   HELPER — Parse date to YYYY-MM format safely
   ============================================================ */
const parseMonthFromDB = (dateValue) => {
  if (!dateValue) return '';
  try {
    const str = String(dateValue);
    if (/^\d{4}-\d{2}$/.test(str)) return str;
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str.slice(0, 7);
    const match = str.match(/^(\d{4})-(\d{2})/);
    if (match) return `${match[1]}-${match[2]}`;
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      return `${year}-${month}`;
    }
    return '';
  } catch (err) {
    console.error('Parse month error:', err);
    return '';
  }
};

export default function Bonuses() {
  const [items, setItems] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({
    total_amount: 0,
    approved_count: 0,
    pending_count: 0,
    paid_count: 0,
  });

  const now = new Date();
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    month: '',
    year: now.getFullYear(),
    limit: 10,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const [form, setForm] = useState({
    employee_id: '',
    bonus_type: 'Festival',
    bonus_amount: '',
    bonus_month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
    reason: '',
    status: 'pending',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, s] = await Promise.all([
        api.get('/bonuses', { params: { ...filters } }),
        api.get('/bonuses/stats'),
      ]);
      setItems(r.data.data);
      setStats(s.data.data);
    } catch (e) {
      showMsg('error', 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    api.get('/employees', { params: { limit: 1000 } })
      .then(({ data }) => setEmployees(data.data))
      .catch(() => {});
  }, []);

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 4000);
  };

  const openAdd = () => {
    setEditing(null);
    setForm({
      employee_id: '',
      bonus_type: 'Festival',
      bonus_amount: '',
      bonus_month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
      reason: '',
      status: 'pending',
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    const parsedMonth = parseMonthFromDB(item.bonus_month);
    setEditing(item);
    setForm({
      employee_id: String(item.employee_id || ''),
      bonus_type: item.bonus_type || 'Festival',
      bonus_amount: String(item.bonus_amount || ''),
      bonus_month: parsedMonth,
      reason: item.reason || '',
      status: item.status || 'pending',
    });
    setModalOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;

    if (!form.employee_id) return showMsg('error', 'Please select employee');
    if (!form.bonus_amount || Number(form.bonus_amount) <= 0)
      return showMsg('error', 'Please enter valid bonus amount');
    if (!form.bonus_month || form.bonus_month.length < 7)
      return showMsg('error', 'Please select valid bonus month');

    setSaving(true);
    try {
      const bonusMonth = form.bonus_month.length === 7
        ? `${form.bonus_month}-01`
        : form.bonus_month;

      const payload = {
        employee_id: Number(form.employee_id),
        bonus_type: form.bonus_type,
        bonus_amount: Number(form.bonus_amount),
        bonus_month: bonusMonth,
        reason: form.reason || null,
        status: form.status,
      };

      if (editing) {
        await api.put(`/bonuses/${editing.bonus_id}`, payload);
        showMsg('success', 'Bonus updated successfully');
      } else {
        await api.post('/bonuses', payload);
        showMsg('success', 'Bonus added successfully');
      }

      setModalOpen(false);
      setEditing(null);
      setForm({
        employee_id: '',
        bonus_type: 'Festival',
        bonus_amount: '',
        bonus_month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
        reason: '',
        status: 'pending',
      });
      setTimeout(() => load(), 300);
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const del = async (id) => {
    if (!window.confirm('Delete this bonus?')) return;
    try {
      await api.delete(`/bonuses/${id}`);
      showMsg('success', 'Deleted');
      load();
    } catch (e) {
      showMsg('error', 'Delete failed');
    }
  };

  // ✅ પેજિનેશન લોજિક
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;
  const totalPages = Math.ceil(items.length / itemsPerPage) || 1;
  const indexOfLastItem = page * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = items.slice(indexOfFirstItem, indexOfLastItem);

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [filters.search, filters.status]);

  return (
    <div className="admin-dashboard">
      <div style={{ marginBottom: 12 }}>
        <BackButton label="Back" />
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span className="title-icon"><IconBonus /></span>
            Bonuses
          </h1>
          <p className="page-subtitle">Manage employee bonuses</p>
        </div>
        <button className="btn-primary" onClick={openAdd}>+ Add Bonus</button>
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div className="attendance-stats">
        <div className="att-stat-card stat-blue">
          <div className="att-stat-label">Total Bonus</div>
          <div className="att-stat-value">
            ₹{Number(stats.total_amount || 0).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="att-stat-card stat-green">
          <div className="att-stat-label">Approved</div>
          <div className="att-stat-value">{stats.approved_count || 0}</div>
        </div>
        <div className="att-stat-card stat-orange">
          <div className="att-stat-label">Pending</div>
          <div className="att-stat-value">{stats.pending_count || 0}</div>
        </div>
        <div className="att-stat-card stat-purple">
          <div className="att-stat-label">Paid</div>
          <div className="att-stat-value">{stats.paid_count || 0}</div>
        </div>
      </div>

      <div className="filters-bar">
        <div className="filter-search">
          <IconSearch />
          <input
            placeholder="Search by employee..."
            value={filters.search}
            onChange={(e) => {
              setFilters({ ...filters, search: e.target.value });
              setPage(1);
            }}
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => {
            setFilters({ ...filters, status: e.target.value });
            setPage(1);
          }}
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="paid">Paid</option>
        </select>
      </div>

      <div className="dashboard-card">
        <div className="card-header">
          <h3>All Bonuses ({items.length})</h3>
        </div>

        {loading ? (
          <div className="loading-state">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconBonus /></div>
            <h3>No bonuses</h3>
            <button className="btn-primary" onClick={openAdd}>+ Add Bonus</button>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Type</th>
                    <th>Month</th>
                    <th>Amount</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((b) => (
                    <tr key={b.bonus_id}>
                      <td>
                        <div className="employee-cell">
                          <div className="emp-avatar">
                            {b.photo ? (
                              <img
                                src={b.photo}
                                alt={b.first_name}
                                onError={(evt) => {
                                  evt.target.style.display = 'none';
                                  evt.target.parentNode.textContent = `${b.first_name?.[0] || ''}${b.last_name?.[0] || ''}`;
                                }}
                              />
                            ) : (
                              `${b.first_name?.[0] || ''}${b.last_name?.[0] || ''}`
                            )}
                          </div>
                          <div>
                            <div className="emp-name">{b.first_name} {b.last_name}</div>
                            <div className="emp-email">{b.employee_code}</div>
                          </div>
                        </div>
                      </td>
                      <td>{b.bonus_type}</td>
                      <td>
                        {b.bonus_month
                          ? new Date(b.bonus_month).toLocaleDateString('en-IN', {
                              month: 'short',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>
                      <td><strong>₹{Number(b.bonus_amount).toLocaleString('en-IN')}</strong></td>
                      <td>{b.reason || '—'}</td>
                      <td>
                        <span className={`status-badge status-${
                          b.status === 'paid' || b.status === 'approved' ? 'paid'
                          : b.status === 'rejected' ? 'danger' : 'pending'
                        }`}>
                          {b.status}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button className="btn-icon btn-edit" onClick={() => openEdit(b)} title="Edit">✏️</button>
                          <button className="btn-icon btn-delete" onClick={() => del(b.bonus_id)} title="Delete">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ✅ પેજિનેશન */}
            <div className="pagination">
              <div className="pagination-info">
                Page {page} of {totalPages} • Total: {items.length}
              </div>
              <div className="pagination-controls">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
                  ← Prev
                </button>
                <span className="page-current">{page}</span>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                  Next →
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? 'Edit Bonus' : 'Add Bonus'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form className="modal-body" onSubmit={submit}>
              <div className="form-grid">
                <div className="form-field form-field-full">
                  <label>Employee *</label>
                  <select
                    value={form.employee_id}
                    onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                  >
                    <option value="">Select Employee</option>
                    {employees.map((emp) => (
                      <option key={emp.employee_id} value={emp.employee_id}>
                        {emp.employee_code} — {emp.first_name} {emp.last_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Bonus Type *</label>
                  <select
                    value={form.bonus_type}
                    onChange={(e) => setForm({ ...form, bonus_type: e.target.value })}
                  >
                    {BONUS_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Amount *</label>
                  <input
                    type="number"
                    value={form.bonus_amount}
                    onChange={(e) => setForm({ ...form, bonus_amount: e.target.value })}
                    placeholder="0.00"
                  />
                </div>

                <div className="form-field">
                  <label>Month *</label>
                  <input
                    type="month"
                    value={form.bonus_month}
                    onChange={(e) => setForm({ ...form, bonus_month: e.target.value })}
                  />
                </div>

                <div className="form-field">
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="paid">Paid</option>
                  </select>
                </div>

                <div className="form-field form-field-full">
                  <label>Reason</label>
                  <textarea
                    rows="2"
                    value={form.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                    placeholder="Optional reason..."
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editing ? 'Update Bonus' : 'Add Bonus'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}