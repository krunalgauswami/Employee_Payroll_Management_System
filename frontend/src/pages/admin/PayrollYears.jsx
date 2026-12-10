import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { IconCalendarYear } from '../../components/icons';
import '../../styles/admin-crud.css';
import BackButton from '../../components/BackButton';

export default function PayrollYears() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    year_value: new Date().getFullYear(),
    start_date: '',
    end_date: '',
    status: 'active',
  });
  const [msg, setMsg] = useState({ type: '', text: '' });

  // ✅ પેજિનેશન સ્ટેટ
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/masters/years');
      setItems(data.data);
    } catch (e) {
      showMsg('error', 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 4000);
  };

  const calcDates = (year) => {
    const y = Number(year);
    if (!y) return { start_date: '', end_date: '' };
    return {
      start_date: `${y}-04-01`,
      end_date: `${y + 1}-03-31`,
    };
  };

  const handleYearChange = (val) => {
    const { start_date, end_date } = calcDates(val);
    setForm({ ...form, year_value: val, start_date, end_date });
  };

  const openAdd = () => {
    setEditing(null);
    const currentYear = new Date().getFullYear();
    const { start_date, end_date } = calcDates(currentYear);
    setForm({
      year_value: currentYear,
      start_date,
      end_date,
      status: 'active',
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      year_value: item.year_value,
      start_date: item.start_date?.slice(0, 10) || '',
      end_date: item.end_date?.slice(0, 10) || '',
      status: item.status,
    });
    setModalOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.year_value) return showMsg('error', 'Year required');
    try {
      if (editing) {
        await api.put(`/masters/years/${editing.year_id}`, form);
        showMsg('success', 'Year updated');
      } else {
        await api.post('/masters/years', form);
        showMsg('success', 'Year added');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Save failed');
    }
  };

  const del = async (id, year) => {
    if (!window.confirm(`Delete year ${year}?`)) return;
    try {
      await api.delete(`/masters/years/${id}`);
      showMsg('success', 'Deleted');
      load();
    } catch (e) {
      showMsg('error', 'Delete failed');
    }
  };

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }) : '—';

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
            <span className="title-icon"><IconCalendarYear /></span>
            Payroll Years
          </h1>
          <p className="page-subtitle">Manage financial years (Apr 1 - Mar 31)</p>
        </div>
        <button className="btn-primary" onClick={openAdd}>+ Add Year</button>
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div className="dashboard-card">
        <div className="card-header">
          <h3>All Years ({items.length})</h3>
        </div>

        {loading ? (
          <div className="loading-state">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconCalendarYear /></div>
            <h3>No years added</h3>
            <button className="btn-primary" onClick={openAdd}>+ Add Year</button>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Financial Period</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((y) => (
                    <tr key={y.year_id}>
                      <td>
                        <strong style={{ fontSize: '1.05rem' }}>
                          {y.year_label || `${y.year_value}-${Number(y.year_value) + 1}`}
                        </strong>
                      </td>
                      <td>
                        <span className="financial-period-badge">
                          📅 Apr {y.year_value} - Mar {Number(y.year_value) + 1}
                        </span>
                      </td>
                      <td>{formatDate(y.start_date)}</td>
                      <td>{formatDate(y.end_date)}</td>
                      <td>
                        <span className={`status-badge ${y.status === 'active' ? 'status-paid' : 'status-pending'}`}>
                          {y.status}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button className="btn-icon btn-edit" onClick={() => openEdit(y)}>✏️</button>
                          <button className="btn-icon btn-delete" onClick={() => del(y.year_id, y.year_value)}>🗑️</button>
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
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  ← Prev
                </button>
                <span className="page-current">{page}</span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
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
              <h2>{editing ? 'Edit Payroll Year' : 'Add Payroll Year'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form className="modal-body" onSubmit={submit}>
              <div className="form-grid">
                <div className="form-field form-field-full">
                  <label>Year *</label>
                  <input
                    type="number"
                    min="2000"
                    max="2100"
                    value={form.year_value}
                    onChange={(e) => handleYearChange(e.target.value)}
                    placeholder="e.g. 2026"
                  />
                  {form.year_value && (
                    <small style={{
                      color: '#1e6ce0',
                      marginTop: 6,
                      fontWeight: 600,
                      fontSize: '0.85rem',
                    }}>
                      💡 Financial Year: {form.year_value}-{Number(form.year_value) + 1}
                    </small>
                  )}
                </div>

                <div className="form-field">
                  <label>Start Date</label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  />
                </div>

                <div className="form-field">
                  <label>End Date</label>
                  <input
                    type="date"
                    value={form.end_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  />
                </div>

                <div className="form-field form-field-full">
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="active">Active</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editing ? 'Update' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}