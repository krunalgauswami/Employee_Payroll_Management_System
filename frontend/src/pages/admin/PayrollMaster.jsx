import { useEffect, useState } from 'react';
import api from '../../api/axios';
import SalaryForm from '../../components/SalaryForm';
import BackButton from '../../components/BackButton';
import { IconSearch, IconSalary } from '../../components/icons';
import '../../styles/admin-crud.css';

export default function PayrollMaster() {
  const [items, setItems] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [viewItem, setViewItem] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  // ✅ પેજિનેશન સ્ટેટ
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const load = async () => {
    setLoading(true);
    try {
      const [s, d] = await Promise.all([
        api.get('/salary', { params: { department_id: filterDept, search } }),
        api.get('/masters/departments'),
      ]);
      setItems(s.data.data);
      setDepartments(d.data.data);
    } catch (e) {
      showMsg('error', 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const { data } = await api.get('/employees', { params: { limit: 1000 } });
      setEmployees(data.data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { load(); setPage(1); }, [filterDept, search]); // eslint-disable-line
  useEffect(() => { loadEmployees(); }, []);

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 4000);
  };

  const calcEarnings = (r) => ({
    basic: Number(r.basic_salary || 0),
    hra: Number(r.hra || 0),
    transport: Number(r.transport_allowance || 0),
    medical: Number(r.medical_allowance || 0),
    other: Number(r.other_allowance || 0),
  });

  const calcGross = (r) => {
    const e = calcEarnings(r);
    return e.basic + e.hra + e.transport + e.medical + e.other;
  };

  const calcDeductions = (r) => {
    const pf = (Number(r.basic_salary || 0) * Number(r.pf_percentage || 12)) / 100;
    const pt = Number(r.professional_tax || 0);
    const tds = Number(r.basic_salary || 0) > 50000 ? Number(r.basic_salary || 0) * 0.05 : 0;
    return { pf, pt, tds };
  };

  const calcNet = (r) => {
    const gross = calcGross(r);
    const d = calcDeductions(r);
    return gross - d.pf - d.pt - d.tds;
  };

  const totals = items.reduce(
    (acc, r) => {
      acc.gross += calcGross(r);
      acc.net += calcNet(r);
      const d = calcDeductions(r);
      acc.pf += d.pf;
      acc.tax += d.pt + d.tds;
      return acc;
    },
    { gross: 0, net: 0, pf: 0, tax: 0 }
  );

  const handleAdd = () => {
    setEditingId(null);
    setModalOpen(true);
  };

  const handleEdit = (item) => {
    if (!item.salary_structure_id) {
      showMsg('error', 'No salary structure found. Please add one.');
      return;
    }
    setEditingId(item.salary_structure_id);
    setModalOpen(true);
  };

  const handleDelete = async (item) => {
    if (!item.salary_structure_id) {
      showMsg('error', 'No salary structure to delete');
      return;
    }
    const name = `${item.first_name} ${item.last_name}`;
    if (!window.confirm(`Delete salary structure for "${name}"?`)) return;

    try {
      await api.delete(`/salary/${item.salary_structure_id}`);
      showMsg('success', 'Salary structure deleted');
      load();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Delete failed');
    }
  };

  const handleSaved = () => {
    setModalOpen(false);
    setEditingId(null);
    showMsg('success', editingId ? 'Salary updated' : 'Salary structure added');
    load();
  };

  // ✅ પેજિનેશન લોજિક
  const totalPages = Math.ceil(items.length / itemsPerPage) || 1;
  const indexOfLastItem = page * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = items.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className="admin-dashboard">
      {/* Back Button */}
      <div style={{ marginBottom: 12 }}>
        <BackButton label="Back" />
      </div>

      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span className="title-icon"><IconSalary /></span>
            Payroll Master
          </h1>
          <p className="page-subtitle">
            Employee salary structures — Earnings & Deductions
          </p>
        </div>
        <button className="btn-primary" onClick={handleAdd}>
          + Add Salary Structure
        </button>
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {/* Summary Cards */}
      <div className="attendance-stats">
        <div className="att-stat-card stat-blue">
          <div className="att-stat-label">Employees</div>
          <div className="att-stat-value">{items.length}</div>
        </div>
        <div className="att-stat-card stat-green">
          <div className="att-stat-label">Total Gross</div>
          <div className="att-stat-value">₹{totals.gross.toLocaleString('en-IN')}</div>
        </div>
        <div className="att-stat-card stat-orange">
          <div className="att-stat-label">Total PF</div>
          <div className="att-stat-value">₹{totals.pf.toFixed(0)}</div>
        </div>
        <div className="att-stat-card stat-purple">
          <div className="att-stat-label">Total Tax</div>
          <div className="att-stat-value">₹{totals.tax.toFixed(0)}</div>
        </div>
        <div className="att-stat-card stat-emerald">
          <div className="att-stat-label">Total Net</div>
          <div className="att-stat-value">₹{totals.net.toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="filter-search">
          <IconSearch />
          <input
            placeholder="Search by name or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.department_id} value={d.department_id}>
              {d.department_name}
            </option>
          ))}
        </select>
        {(search || filterDept) && (
          <button
            className="btn-secondary"
            onClick={() => { setSearch(''); setFilterDept(''); }}
          >
            Reset
          </button>
        )}
      </div>

      {/* Table */}
      <div className="dashboard-card">
        <div className="card-header">
          <h3>Salary Structures ({items.length})</h3>
        </div>

        {loading ? (
          <div className="loading-state">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconSalary /></div>
            <h3>No salary structures</h3>
            <p>Add salary structure for employees</p>
            <button className="btn-primary" onClick={handleAdd}>
              + Add Salary Structure
            </button>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Basic</th>
                    <th>HRA</th>
                    <th>Allowances</th>
                    <th>Gross</th>
                    <th>PF</th>
                    <th>Tax</th>
                    <th>Net</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((r) => {
                    const e = calcEarnings(r);
                    const d = calcDeductions(r);
                    const gross = calcGross(r);
                    const net = calcNet(r);
                    const allowances = e.transport + e.medical + e.other;
                    const hasStructure = !!r.salary_structure_id;

                    return (
                      <tr key={r.employee_id}>
                        <td>
                          <div className="employee-cell">
                            <div className="emp-avatar">
                              {r.photo ? (
                                <img 
                                  src={r.photo} 
                                  alt={r.first_name}
                                  onError={(evt) => {
                                    evt.target.style.display = 'none';
                                    evt.target.parentNode.textContent = `${r.first_name?.[0] || ''}${r.last_name?.[0] || ''}`;
                                  }}
                                />
                              ) : (
                                `${r.first_name?.[0] || ''}${r.last_name?.[0] || ''}`
                              )}
                            </div>
                            <div>
                              <div className="emp-name">
                                {r.first_name} {r.last_name}
                              </div>
                              <div className="emp-email">{r.employee_code}</div>
                            </div>
                          </div>
                        </td>
                        <td>{r.department_name || '—'}</td>
                        <td>₹{e.basic.toLocaleString('en-IN')}</td>
                        <td>₹{e.hra.toLocaleString('en-IN')}</td>
                        <td>₹{allowances.toLocaleString('en-IN')}</td>
                        <td><strong>₹{gross.toLocaleString('en-IN')}</strong></td>
                        <td style={{ color: '#dc2626' }}>₹{d.pf.toFixed(0)}</td>
                        <td style={{ color: '#dc2626' }}>₹{(d.pt + d.tds).toFixed(0)}</td>
                        <td>
                          <strong style={{ color: '#059669' }}>
                            ₹{net.toLocaleString('en-IN')}
                          </strong>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button
                              className="btn-icon"
                              title="View"
                              onClick={() => setViewItem(r)}
                            >
                              👁️
                            </button>
                            <button
                              className="btn-icon btn-edit"
                              title={hasStructure ? 'Edit' : 'Add'}
                              onClick={() => hasStructure ? handleEdit(r) : (setEditingId(null), setModalOpen(true))}
                            >
                              {hasStructure ? '✏️' : '➕'}
                            </button>
                            {hasStructure && (
                              <button
                                className="btn-icon btn-delete"
                                title="Delete"
                                onClick={() => handleDelete(r)}
                              >
                                🗑️
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                    <td colSpan="5" style={{ textAlign: 'right', paddingRight: 20 }}>
                      TOTAL:
                    </td>
                    <td>₹{totals.gross.toLocaleString('en-IN')}</td>
                    <td style={{ color: '#dc2626' }}>₹{totals.pf.toFixed(0)}</td>
                    <td style={{ color: '#dc2626' }}>₹{totals.tax.toFixed(0)}</td>
                    <td style={{ color: '#059669' }}>₹{totals.net.toLocaleString('en-IN')}</td>
                    <td></td>
                  </tr>
                </tfoot>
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

      {/* View Modal */}
      {viewItem && (
        <SalaryViewModal item={viewItem} onClose={() => setViewItem(null)} />
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <SalaryForm
          salaryId={editingId}
          employees={employees}
          onClose={() => setModalOpen(false)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}

/* ============================================================
   SALARY VIEW MODAL
   ============================================================ */
function SalaryViewModal({ item, onClose }) {
  const e = {
    basic: Number(item.basic_salary || 0),
    hra: Number(item.hra || 0),
    transport: Number(item.transport_allowance || 0),
    medical: Number(item.medical_allowance || 0),
    other: Number(item.other_allowance || 0),
  };
  const gross = e.basic + e.hra + e.transport + e.medical + e.other;
  const pf = (Number(item.basic_salary || 0) * Number(item.pf_percentage || 12)) / 100;
  const pt = Number(item.professional_tax || 0);
  const tds = Number(item.basic_salary || 0) > 50000 ? Number(item.basic_salary || 0) * 0.05 : 0;
  const totalDed = pf + pt + tds;
  const net = gross - totalDed;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(ev) => ev.stopPropagation()}>
        <div className="modal-header">
          <h2>Salary Details</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="emp-profile-header" style={{ padding: 16 }}>
            <div className="emp-profile-avatar" style={{ width: 56, height: 56, fontSize: '1.2rem' }}>
              {item.first_name?.[0]}{item.last_name?.[0] || ''}
            </div>
            <div>
              <h2 className="emp-profile-name" style={{ fontSize: '1.1rem' }}>
                {item.first_name} {item.last_name}
              </h2>
              <p className="emp-profile-role" style={{ fontSize: '0.85rem' }}>
                {item.employee_code} • {item.department_name || '—'}
              </p>
            </div>
          </div>

          <div className="profile-section">
            <h3 className="profile-section-title" style={{ color: '#059669' }}>
              💰 EARNINGS
            </h3>
            <div className="salary-summary">
              <div className="salary-row"><span>Basic Salary</span><span>₹{e.basic.toLocaleString('en-IN')}</span></div>
              <div className="salary-row"><span>HRA</span><span>₹{e.hra.toLocaleString('en-IN')}</span></div>
              <div className="salary-row"><span>Transport Allowance</span><span>₹{e.transport.toLocaleString('en-IN')}</span></div>
              <div className="salary-row"><span>Medical Allowance</span><span>₹{e.medical.toLocaleString('en-IN')}</span></div>
              <div className="salary-row"><span>Other Allowance</span><span>₹{e.other.toLocaleString('en-IN')}</span></div>
              <div className="salary-row salary-divider">
                <span><strong>Gross Salary</strong></span>
                <span><strong style={{ color: '#059669' }}>₹{gross.toLocaleString('en-IN')}</strong></span>
              </div>
            </div>
          </div>

          <div className="profile-section">
            <h3 className="profile-section-title" style={{ color: '#dc2626' }}>📉 DEDUCTIONS</h3>
            <div className="salary-summary">
              <div className="salary-row"><span>PF ({item.pf_percentage || 12}%)</span><span style={{ color: '#dc2626' }}>₹{pf.toFixed(2)}</span></div>
              <div className="salary-row"><span>Professional Tax</span><span style={{ color: '#dc2626' }}>₹{pt.toLocaleString('en-IN')}</span></div>
              <div className="salary-row"><span>TDS / Income Tax (5%)</span><span style={{ color: '#dc2626' }}>₹{tds.toFixed(2)}</span></div>
              <div className="salary-row salary-divider">
                <span><strong>Total Deductions</strong></span>
                <span><strong style={{ color: '#dc2626' }}>₹{totalDed.toFixed(2)}</strong></span>
              </div>
            </div>
          </div>

          <div style={{
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            color: '#fff',
            padding: '20px 24px',
            borderRadius: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 8,
          }}>
            <div>
              <div style={{ fontSize: '0.85rem', opacity: 0.9, marginBottom: 4 }}>
                NET SALARY (per month)
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, letterSpacing: -0.5 }}>
                ₹{net.toLocaleString('en-IN')}
              </div>
            </div>
            <div style={{ fontSize: '2.5rem' }}>💰</div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}