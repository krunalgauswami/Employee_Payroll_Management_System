import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { IconSearch, IconDepartment } from '../../components/icons';
import '../../styles/admin-crud.css';
import BackButton from '../../components/BackButton';

export default function Departments() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ department_name: '', description: '', status: 'active' });
  const [msg, setMsg] = useState({ type: '', text: '' });

  // ✅ પેજિનેશન સ્ટેટ
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/masters/departments');
      setItems(data.data);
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
    setForm({ department_name: '', description: '', status: 'active' });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      department_name: item.department_name,
      description: item.description || '',
      status: item.status,
    });
    setModalOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.department_name.trim()) {
      showMsg('error', 'Name required');
      return;
    }
    try {
      if (editing) {
        await api.put(`/masters/departments/${editing.department_id}`, form);
        showMsg('success', 'Department updated');
      } else {
        await api.post('/masters/departments', form);
        showMsg('success', 'Department added');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Save failed');
    }
  };

  const del = async (id, name) => {
    if (!window.confirm(`Delete department "${name}"?`)) return;
    try {
      await api.delete(`/masters/departments/${id}`);
      showMsg('success', 'Deleted');
      load();
    } catch (e) { showMsg('error', e.response?.data?.message || 'Delete failed'); }
  };

  const filtered = items.filter((d) =>
    d.department_name.toLowerCase().includes(search.toLowerCase())
  );

  // ✅ પેજિનેશન લોજિક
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
            <span className="title-icon"><IconDepartment /></span>
            Departments
          </h1>
          <p className="page-subtitle">Manage organization departments</p>
        </div>
        <button className="btn-primary" onClick={openAdd}>+ Add Department</button>
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div className="filters-bar">
        <div className="filter-search">
          <IconSearch />
          <input
            placeholder="Search departments..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      <div className="dashboard-card">
        <div className="card-header">
          <h3>All Departments ({filtered.length})</h3>
        </div>

        {loading ? (
          <div className="loading-state">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconDepartment /></div>
            <h3>No departments</h3>
            <p>Add your first department</p>
            <button className="btn-primary" onClick={openAdd}>+ Add Department</button>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Employees</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((d) => (
                    <tr key={d.department_id}>
                      <td><strong>{d.department_name}</strong></td>
                      <td>{d.description || '—'}</td>
                      <td>{d.employee_count || 0}</td>
                      <td>
                        <span className={`status-badge ${d.status === 'active' ? 'status-paid' : 'status-pending'}`}>
                          {d.status}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button className="btn-icon btn-edit" onClick={() => openEdit(d)}>✏️</button>
                          <button className="btn-icon btn-delete" onClick={() => del(d.department_id, d.department_name)}>🗑️</button>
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
              <h2>{editing ? 'Edit Department' : 'Add Department'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form className="modal-body" onSubmit={submit}>
              <div className="form-grid">
                <div className="form-field form-field-full">
                  <label>Department Name *</label>
                  <input
                    value={form.department_name}
                    onChange={(e) => setForm({ ...form, department_name: e.target.value })}
                  />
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
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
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