import { useEffect, useState, useCallback } from 'react';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import { IconSearch, IconIncrement } from '../../components/icons';
import '../../styles/admin-crud.css';

export default function Increments() {
  const [items, setItems] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ total_amount: 0, approved_count: 0, pending_count: 0 });

  const [filters, setFilters] = useState({ search: '', status: '' });
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  // ✅ પેજિનેશન સ્ટેટ
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const [form, setForm] = useState({
    employee_id: '',
    old_salary: '',
    increment_percentage: '',
    increment_amount: '',
    new_salary: '',
    effective_date: '',
    reason: '',
    status: 'pending',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, s] = await Promise.all([
        api.get('/increments', { params: { ...filters, limit: 1000 } }),
        api.get('/increments/stats'),
      ]);
      setItems(r.data.data);
      setStats(s.data.data);
    } catch (e) { showMsg('error', 'Failed to load'); }
    finally { setLoading(false); }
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
      old_salary: '',
      increment_percentage: '',
      increment_amount: '',
      new_salary: '',
      effective_date: new Date().toISOString().slice(0, 10),
      reason: '',
      status: 'pending',
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      employee_id: item.employee_id,
      old_salary: item.old_salary,
      increment_percentage: item.increment_percentage || '',
      increment_amount: item.increment_amount,
      new_salary: item.new_salary,
      effective_date: item.effective_date?.slice(0, 10),
      reason: item.reason || '',
      status: item.status,
    });
    setModalOpen(true);
  };

  const recalcFromPercent = (pct, old) => {
    const o = Number(old) || 0;
    const p = Number(pct) || 0;
    const amt = (o * p) / 100;
    const n = o + amt;
    setForm((f) => ({
      ...f,
      increment_percentage: pct,
      increment_amount: amt.toFixed(2),
      new_salary: n.toFixed(2),
    }));
  };

  const recalcFromAmount = (amt, old) => {
    const o = Number(old) || 0;
    const a = Number(amt) || 0;
    const p = o > 0 ? (a / o) * 100 : 0;
    const n = o + a;
    setForm((f) => ({
      ...f,
      increment_amount: amt,
      increment_percentage: p.toFixed(2),
      new_salary: n.toFixed(2),
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.employee_id || !form.old_salary || !form.new_salary) {
      return showMsg('error', 'Employee, old & new salary required');
    }
    try {
      if (editing) {
        await api.put(`/increments/${editing.increment_id}`, form);
        showMsg('success', 'Increment updated');
      } else {
        await api.post('/increments', form);
        showMsg('success', 'Increment added');
      }
      setModalOpen(false);
      setEditing(null);
      load();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Save failed');
    }
  };

  const del = async (id) => {
    if (!window.confirm('Delete this increment?')) return;
    try {
      await api.delete(`/increments/${id}`);
      showMsg('success', 'Deleted');
      load();
    } catch (e) { showMsg('error', 'Delete failed'); }
  };

  // ✅ પેજિનેશન લોજિક
  const totalPages = Math.ceil(items.length / itemsPerPage) || 1;
  const indexOfLastItem = page * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = items.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className="admin-dashboard">
      <div style={{ marginBottom: 12 }}>
        <BackButton label="Back" />
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span className="title-icon"><IconIncrement /></span>
            Increments
          </h1>
          <p className="page-subtitle">Manage employee salary increments</p>
        </div>
        <button className="btn-primary" onClick={openAdd}>+ Add Increment</button>
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div className="attendance-stats">
        <div className="att-stat-card stat-blue">
          <div className="att-stat-label">Total Increment</div>
          <div className="att-stat-value">₹{Number(stats.total_amount || 0).toLocaleString('en-IN')}</div>
        </div>
        <div className="att-stat-card stat-green">
          <div className="att-stat-label">Approved</div>
          <div className="att-stat-value">{stats.approved_count || 0}</div>
        </div>
        <div className="att-stat-card stat-orange">
          <div className="att-stat-label">Pending</div>
          <div className="att-stat-value">{stats.pending_count || 0}</div>
        </div>
      </div>

      <div className="filters-bar">
        <div className="filter-search">
          <IconSearch />
          <input
            placeholder="Search by employee..."
            value={filters.search}
            onChange={(e) => { setFilters({ ...filters, search: e.target.value }); setPage(1); }}
          />
        </div>
        <select value={filters.status} onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(1); }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="dashboard-card">
        <div className="card-header"><h3>All Increments ({items.length})</h3></div>

        {loading ? (
          <div className="loading-state">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconIncrement /></div>
            <h3>No increments</h3>
            <button className="btn-primary" onClick={openAdd}>+ Add Increment</button>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Old Salary</th>
                    <th>Increment</th>
                    <th>New Salary</th>
                    <th>Effective</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((i) => (
                    <tr key={i.increment_id}>
                      <td>
                        <div className="employee-cell">
                          <div className="emp-avatar">
                            {i.photo ? (
                              <img 
                                src={i.photo} 
                                alt={i.first_name}
                                onError={(evt) => {
                                  evt.target.style.display = 'none';
                                  evt.target.parentNode.textContent = `${i.first_name?.[0] || ''}${i.last_name?.[0] || ''}`;
                                }}
                              />
                            ) : (
                              `${i.first_name?.[0] || ''}${i.last_name?.[0] || ''}`
                            )}
                          </div>
                          <div>
                            <div className="emp-name">{i.first_name} {i.last_name}</div>
                            <div className="emp-email">{i.employee_code}</div>
                          </div>
                        </div>
                      </td>
                      <td>₹{Number(i.old_salary).toLocaleString('en-IN')}</td>
                      <td>
                        <span style={{ color: '#059669', fontWeight: 600 }}>
                          ₹{Number(i.increment_amount).toLocaleString('en-IN')}
                        </span>
                        {i.increment_percentage > 0 && (
                          <span style={{ fontSize: '0.75rem', color: '#64748b', marginLeft: 6 }}>
                            ({Number(i.increment_percentage).toFixed(2)}%)
                          </span>
                        )}
                      </td>
                      <td><strong>₹{Number(i.new_salary).toLocaleString('en-IN')}</strong></td>
                      <td>{i.effective_date ? new Date(i.effective_date).toLocaleDateString('en-IN') : '—'}</td>
                      <td>
                        <span className={`status-badge ${
                          i.status === 'approved' ? 'status-paid' :
                          i.status === 'rejected' ? 'status-danger' : 'status-pending'
                        }`}>
                          {i.status}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button className="btn-icon btn-edit" onClick={() => openEdit(i)}>✏️</button>
                          <button className="btn-icon btn-delete" onClick={() => del(i.increment_id)}>🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ✅ પેજિનેશન */}
            <div className="pagination">
              <div className="pagination-info">Page {page} of {totalPages} • Total: {items.length}</div>
              <div className="pagination-controls">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
                <span className="page-current">{page}</span>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next →</button>
              </div>
            </div>
          </>
        )}
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? 'Edit Increment' : 'Add Increment'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form className="modal-body" onSubmit={submit}>
              <div className="form-grid">
                <div className="form-field form-field-full">
                  <label>Employee *</label>
                  <select value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
                    <option value="">Select Employee</option>
                    {employees.map((emp) => (
                      <option key={emp.employee_id} value={emp.employee_id}>
                        {emp.employee_code} — {emp.first_name} {emp.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Old Salary *</label>
                  <input type="number" value={form.old_salary} onChange={(e) => setForm({ ...form, old_salary: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Increment %</label>
                  <input type="number" value={form.increment_percentage} onChange={(e) => recalcFromPercent(e.target.value, form.old_salary)} />
                </div>
                <div className="form-field">
                  <label>Increment Amount</label>
                  <input type="number" value={form.increment_amount} onChange={(e) => recalcFromAmount(e.target.value, form.old_salary)} />
                </div>
                <div className="form-field">
                  <label>New Salary *</label>
                  <input type="number" value={form.new_salary} onChange={(e) => setForm({ ...form, new_salary: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Effective Date *</label>
                  <input type="date" value={form.effective_date} onChange={(e) => setForm({ ...form, effective_date: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div className="form-field form-field-full">
                  <label>Reason</label>
                  <textarea rows="2" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}