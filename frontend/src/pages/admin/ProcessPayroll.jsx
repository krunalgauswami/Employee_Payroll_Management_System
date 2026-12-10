import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { IconProcess } from '../../components/icons';
import '../../styles/admin-crud.css';
import BackButton from '../../components/BackButton';

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function ProcessPayroll() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [processing, setProcessing] = useState(false);
  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState({ total_records: 0, total_net: 0, paid_count: 0, draft_count: 0, approved_count: 0 });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [filterStatus, setFilterStatus] = useState('');

  // ✅ પેજિનેશન સ્ટેટ
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 5000);
  };

  const load = async () => {
    setLoading(true);
    try {
      const [r, s] = await Promise.all([
        api.get('/payroll', { params: { month, year, limit: 1000, status: filterStatus } }),
        api.get('/payroll/stats', { params: { month, year } }),
      ]);
      setRecords(r.data.data);
      setStats(s.data.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); setPage(1); }, [month, year, filterStatus]);

  const handleProcess = async () => {
    if (!window.confirm(`Process payroll for ${monthNames[month - 1]} ${year}?\n\nThis will generate payroll for all active employees.`)) return;
    setProcessing(true);
    try {
      const { data } = await api.post('/payroll/process', { month, year });
      showMsg('success', data.message);
      load();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Process failed');
    } finally {
      setProcessing(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/payroll/${id}/status`, { status });
      showMsg('success', `Status updated to "${status}"`);
      setTimeout(() => load(), 300);
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Update failed');
    }
  };

  // ✅ પેજિનેશન લોજિક
  const totalPages = Math.ceil(records.length / itemsPerPage) || 1;
  const indexOfLastItem = page * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = records.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className="admin-dashboard">
      <div style={{ marginBottom: 12 }}>
        <BackButton label="Back" />
      </div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span className="title-icon"><IconProcess /></span>
            Process Payroll
          </h1>
          <p className="page-subtitle">Generate monthly payroll for all employees</p>
        </div>
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div className="dashboard-card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div className="form-field" style={{ flex: 1, minWidth: 180 }}>
            <label>Month</label>
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
              {monthNames.map((m, i) => (
                <option key={i} value={i + 1}>{m}</option>
              ))}
            </select>
          </div>
          <div className="form-field" style={{ flex: 1, minWidth: 140 }}>
            <label>Year</label>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
              {[2024, 2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <button className="btn-primary" onClick={handleProcess} disabled={processing} style={{ height: 44 }}>
            {processing ? 'Processing...' : '⚙️ Process Payroll'}
          </button>
        </div>
      </div>

      <div className="attendance-stats">
        <div className="att-stat-card stat-blue">
          <div className="att-stat-label">Total Records</div>
          <div className="att-stat-value">{stats.total_records || 0}</div>
        </div>
        <div className="att-stat-card stat-green">
          <div className="att-stat-label">Total Net Pay</div>
          <div className="att-stat-value">₹{Number(stats.total_net || 0).toLocaleString('en-IN')}</div>
        </div>
        <div className="att-stat-card stat-orange">
          <div className="att-stat-label">Draft</div>
          <div className="att-stat-value">{stats.draft_count || 0}</div>
        </div>
        <div className="att-stat-card stat-purple">
          <div className="att-stat-label">Approved</div>
          <div className="att-stat-value">{stats.approved_count || 0}</div>
        </div>
        <div className="att-stat-card stat-emerald">
          <div className="att-stat-label">Paid</div>
          <div className="att-stat-value">{stats.paid_count || 0}</div>
        </div>
      </div>

      <div className="filters-bar">
        <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          <option value="draft">Draft</option>
          <option value="calculated">Calculated</option>
          <option value="verified">Verified</option>
          <option value="approved">Approved</option>
          <option value="paid">Paid</option>
        </select>
      </div>

      <div className="dashboard-card">
        <div className="card-header">
          <h3>Payroll Records for {monthNames[month - 1]} {year}</h3>
        </div>

        {loading ? (
          <div className="loading-state">Loading...</div>
        ) : records.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconProcess /></div>
            <h3>No payroll records</h3>
            <p>Click "Process Payroll" to generate payroll for this month</p>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Basic</th>
                    <th>Gross</th>
                    <th>Deductions</th>
                    <th>Net Salary</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((p) => (
                    <tr key={p.payroll_id}>
                      <td>
                        <div className="employee-cell">
                          <div className="emp-avatar">
                            {p.first_name?.[0]}{p.last_name?.[0] || ''}
                          </div>
                          <div>
                            <div className="emp-name">{p.first_name} {p.last_name}</div>
                            <div className="emp-email">{p.employee_code}</div>
                          </div>
                        </div>
                      </td>
                      <td>₹{Number(p.basic_salary || 0).toLocaleString('en-IN')}</td>
                      <td>₹{Number(p.gross_salary || 0).toLocaleString('en-IN')}</td>
                      <td style={{ color: '#dc2626' }}>-₹{Number(p.total_deductions || 0).toLocaleString('en-IN')}</td>
                      <td><strong style={{ color: '#059669' }}>₹{Number(p.net_salary || 0).toLocaleString('en-IN')}</strong></td>
                      <td>
                        <span className={`status-badge ${
                          p.status === 'paid' ? 'status-paid' :
                          p.status === 'approved' ? 'status-paid' :
                          p.status === 'draft' ? 'status-pending' : 'status-pending'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td>
                        <select
                          value={p.status}
                          onChange={(e) => updateStatus(p.payroll_id, e.target.value)}
                          style={{ fontSize: '0.78rem', padding: '4px 8px', borderRadius: 6, border: '1px solid #e2e8f0' }}
                        >
                          <option value="draft">Draft</option>
                          <option value="calculated">Calculated</option>
                          <option value="verified">Verified</option>
                          <option value="approved">Approved</option>
                          <option value="paid">Paid</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ✅ પેજિનેશન */}
            <div className="pagination">
              <div className="pagination-info">
                Page {page} of {totalPages} • Total: {records.length}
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
    </div>
  );
}