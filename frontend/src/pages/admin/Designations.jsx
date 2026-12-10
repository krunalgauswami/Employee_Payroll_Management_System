import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { IconSearch, IconDesignation } from '../../components/icons';
import '../../styles/admin-crud.css';
import BackButton from '../../components/BackButton';

export default function Designations() {
  const [items, setItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    designation_name: '', department_id: '', description: '', status: 'active',
  });
  const [msg, setMsg] = useState({ type: '', text: '' });

  // ✅ પેજિનેશન સ્ટેટ (Employee Master જેવું)
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const load = async () => {
    setLoading(true);
    try {
      const [d, dg] = await Promise.all([
        api.get('/masters/departments'),
        api.get('/masters/designations'),
      ]);
      setDepartments(d.data.data);
      setItems(dg.data.data);
    } catch (e) { showMsg('error', e.response?.data?.message || 'Failed'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 4000);
  };

  const openAdd = () => {
    setEditing(null);
    setForm({ designation_name: '', department_id: '', description: '', status: 'active' });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      designation_name: item.designation_name,
      department_id: item.department_id || '',
      description: item.description || '',
      status: item.status,
    });
    setModalOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.designation_name.trim()) return showMsg('error', 'Name required');
    try {
      if (editing) {
        await api.put(`/masters/designations/${editing.designation_id}`, form);
        showMsg('success', 'Designation updated');
      } else {
        await api.post('/masters/designations', form);
        showMsg('success', 'Designation added');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Save failed');
    }
  };

  const del = async (id, name) => {
    if (!window.confirm(`Delete designation "${name}"?`)) return;
    try {
      await api.delete(`/masters/designations/${id}`);
      showMsg('success', 'Deleted');
      load();
    } catch (e) { showMsg('error', 'Delete failed'); }
  };

  const filtered = items.filter((d) => {
    const s = search.toLowerCase();
    const matchSearch = !s || d.designation_name.toLowerCase().includes(s);
    const matchDept = !filterDept || String(d.department_id) === String(filterDept);
    return matchSearch && matchDept;
  });

  // ✅ પેજિનેશન લોજિક (Employee Master જેવું)
  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const indexOfLastItem = page * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filtered.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className="admin-dashboard">
      <div style={{ marginBottom: 12 }}>
        <BackButton label="Back" />
      </div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span className="title-icon"><IconDesignation /></span>
            Designations
          </h1>
          <p className="page-subtitle">Manage job titles / designations</p>
        </div>
        <button className="btn-primary" onClick={openAdd}>+ Add Designation</button>
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div className="filters-bar">
        <div className="filter-search">
          <IconSearch />
          <input
            placeholder="Search designations..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select
          value={filterDept}
          onChange={(e) => { setFilterDept(e.target.value); setPage(1); }}
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
          ))}
        </select>
      </div>

      <div className="dashboard-card">
        <div className="card-header">
          <h3>All Designations ({filtered.length})</h3>
        </div>

        {loading ? (
          <div className="loading-state">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconDesignation /></div>
            <h3>No designations</h3>
            <button className="btn-primary" onClick={openAdd}>+ Add Designation</button>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Department</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((d) => (
                    <tr key={d.designation_id}>
                      <td><strong>{d.designation_name}</strong></td>
                      <td>{d.department_name || '—'}</td>
                      <td>{d.description || '—'}</td>
                      <td>
                        <span className={`status-badge ${d.status === 'active' ? 'status-paid' : 'status-pending'}`}>
                          {d.status}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button className="btn-icon btn-edit" onClick={() => openEdit(d)}>✏️</button>
                          <button className="btn-icon btn-delete" onClick={() => del(d.designation_id, d.designation_name)}>🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ✅ Employee Master જેવું પેજિનેશન (CSS વાળું) */}
            <div className="pagination">
              <div className="pagination-info">
                Page {page} of {totalPages} • Total: {filtered.length}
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
              <h2>{editing ? 'Edit Designation' : 'Add Designation'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form className="modal-body" onSubmit={submit}>
              <div className="form-grid">
                <div className="form-field form-field-full">
                  <label>Designation Name *</label>
                  <input
                    value={form.designation_name}
                    onChange={(e) => setForm({ ...form, designation_name: e.target.value })}
                  />
                </div>
                <div className="form-field form-field-full">
                  <label>Department</label>
                  <select
                    value={form.department_id}
                    onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => (
                      <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-field form-field-full">
                  <label>Description</label>
                  <textarea
                    rows="2"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
                <div className="form-field form-field-full">
                  <label>Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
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