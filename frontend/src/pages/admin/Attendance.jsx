import { useEffect, useState, useCallback } from 'react';
import api from '../../api/axios';
import AttendanceForm from '../../components/AttendanceForm';
import BackButton from '../../components/BackButton';
import DownloadButton from '../../components/DownloadButton';
import { exportToExcel, exportToPDF } from '../../Utility/exportUtils';
import { IconSearch, IconAttendance } from '../../components/icons';
import '../../styles/admin-crud.css';

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getAttendancePercent(row) {
  if (!row.working_days || row.working_days === 0) return 0;
  return Math.round((row.present_days / row.working_days) * 100);
}

function getPercentClass(percent) {
  if (percent >= 90) return 'percent-excellent';
  if (percent >= 75) return 'percent-good';
  if (percent >= 50) return 'percent-average';
  return 'percent-poor';
}

export default function Attendance() {
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const now = new Date();
  const [filters, setFilters] = useState({
    search: '',
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    limit: 10,
  });

  const [stats, setStats] = useState({
    total_records: 0,
    total_working: 0,
    total_present: 0,
    total_paid_leave: 0,
    total_unpaid_leave: 0,
    total_overtime: 0,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/attendance', {
        params: { ...filters, page },
      });
      setRecords(data.data);
      setTotalPages(data.totalPages);
      setTotal(data.total);
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  const loadStats = async () => {
    try {
      const { data } = await api.get('/attendance/stats', {
        params: { month: filters.month, year: filters.year },
      });
      setStats(data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadEmployees = async () => {
    try {
      const { data } = await api.get('/employees', { params: { limit: 1000 } });
      setEmployees(data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAttendance();
    loadStats();
  }, [loadAttendance]);

  useEffect(() => {
    loadEmployees();
  }, []);

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 4000);
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete attendance for "${name}"?\nThis cannot be undone.`)) return;
    try {
      await api.delete(`/attendance/${id}`);
      showMsg('success', 'Attendance deleted');
      loadAttendance();
      loadStats();
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Delete failed');
    }
  };

  const handleAdd = () => {
    setEditingId(null);
    setModalOpen(true);
  };

  const handleEdit = (id) => {
    setEditingId(id);
    setModalOpen(true);
  };

  const handleSaved = () => {
    setModalOpen(false);
    setEditingId(null);
    showMsg('success', editingId ? 'Attendance updated' : 'Attendance added');
    loadAttendance();
    loadStats();
  };

  const attendancePercent =
    stats.total_working > 0
      ? Math.round((stats.total_present / stats.total_working) * 100)
      : 0;

  /* ============ EXPORT HANDLERS ============ */
  const handleExcelExport = () => {
    exportToExcel(
      records.map((r) => ({
        'Employee Code': r.employee_code,
        'Employee Name': `${r.first_name} ${r.last_name || ''}`,
        Department: r.department_name || '—',
        Month: r.attendance_month
          ? new Date(r.attendance_month).toLocaleDateString('en-IN', {
              month: 'short',
              year: 'numeric',
            })
          : '—',
        'Working Days': r.working_days,
        'Present Days': r.present_days,
        'Paid Leave': r.paid_leave,
        'Unpaid Leave': r.unpaid_leave,
        'Overtime (hrs)': r.overtime_hours,
        'Attendance %': r.working_days
          ? Math.round((r.present_days / r.working_days) * 100) + '%'
          : '0%',
      })),
      'attendance_report'
    );
  };

  const handlePDFExport = () => {
    exportToPDF({
      title: 'Attendance Report',
      meta: {
        Period: `${monthNames[filters.month - 1]} ${filters.year}`,
        'Total Records': records.length,
        'Attendance %': `${attendancePercent}%`,
      },
      data: records,
      columns: [
        { header: 'Code', key: 'employee_code' },
        {
          header: 'Employee',
          key: 'first_name',
          format: (v, r) => `${r.first_name} ${r.last_name || ''}`,
        },
        { header: 'Department', key: 'department_name', format: (v) => v || '—' },
        {
          header: 'Month',
          key: 'attendance_month',
          format: (v) =>
            v
              ? new Date(v).toLocaleDateString('en-IN', {
                  month: 'short',
                  year: 'numeric',
                })
              : '—',
        },
        { header: 'Working', key: 'working_days' },
        { header: 'Present', key: 'present_days' },
        { header: 'Paid Lv', key: 'paid_leave' },
        { header: 'Unpaid Lv', key: 'unpaid_leave' },
        { header: 'Overtime', key: 'overtime_hours' },
        {
          header: 'Att %',
          key: 'working_days',
          format: (v, r) =>
            v ? Math.round((r.present_days / v) * 100) + '%' : '0%',
        },
      ],
      fileName: 'attendance_report',
    });
  };

  return (
    <div className="admin-dashboard">
      {/* Back Button */}
      <div style={{ marginBottom: 12 }}>
        <BackButton label="Back" />
      </div>

      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span className="title-icon"><IconAttendance /></span>
            Attendance
          </h1>
          <p className="page-subtitle">
            Track monthly attendance — working days, present, leave and overtime
          </p>
        </div>
        <div className="page-header-actions">
          <DownloadButton
            disabled={records.length === 0}
            onExcel={handleExcelExport}
            onPDF={handlePDFExport}
          />
          <button className="btn-primary" onClick={handleAdd}>
            + Add Attendance
          </button>
        </div>
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {/* Stats */}
      <div className="attendance-stats">
        <div className="att-stat-card stat-blue">
          <div className="att-stat-label">Total Records</div>
          <div className="att-stat-value">{stats.total_records}</div>
        </div>
        <div className="att-stat-card stat-green">
          <div className="att-stat-label">Working Days</div>
          <div className="att-stat-value">{stats.total_working}</div>
        </div>
        <div className="att-stat-card stat-emerald">
          <div className="att-stat-label">Present Days</div>
          <div className="att-stat-value">{stats.total_present}</div>
        </div>
        <div className="att-stat-card stat-orange">
          <div className="att-stat-label">Attendance %</div>
          <div className="att-stat-value">{attendancePercent}%</div>
        </div>
        <div className="att-stat-card stat-purple">
          <div className="att-stat-label">Overtime</div>
          <div className="att-stat-value">{stats.total_overtime}h</div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="filter-search">
          <IconSearch />
          <input
            type="text"
            placeholder="Search by name or code..."
            value={filters.search}
            onChange={(e) => {
              setFilters({ ...filters, search: e.target.value });
              setPage(1);
            }}
          />
        </div>

        <select
          value={filters.month}
          onChange={(e) => {
            setFilters({ ...filters, month: e.target.value });
            setPage(1);
          }}
        >
          {monthNames.map((m, i) => (
            <option key={i} value={i + 1}>{m}</option>
          ))}
        </select>

        <select
          value={filters.year}
          onChange={(e) => {
            setFilters({ ...filters, year: e.target.value });
            setPage(1);
          }}
        >
          {[2024, 2025, 2026, 2027].map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>

        <button
          className="btn-secondary"
          onClick={() => {
            const d = new Date();
            setFilters({
              search: '',
              month: d.getMonth() + 1,
              year: d.getFullYear(),
              limit: 10,
            });
            setPage(1);
          }}
        >
          Reset
        </button>
      </div>

      {/* Table */}
      <div className="dashboard-card">
        <div className="card-header">
          <h3>Attendance Records ({total})</h3>
        </div>

        {loading ? (
          <div className="loading-state">Loading...</div>
        ) : records.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconAttendance /></div>
            <h3>No attendance records</h3>
            <p>Add attendance for this month to get started</p>
            <button className="btn-primary" onClick={handleAdd}>
              + Add Attendance
            </button>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Month</th>
                    <th>Working</th>
                    <th>Present</th>
                    <th>Paid Lv</th>
                    <th>Unpaid Lv</th>
                    <th>Overtime</th>
                    <th>Attendance %</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => {
                    const percent = getAttendancePercent(r);
                    const monthLabel = r.attendance_month
                      ? new Date(r.attendance_month).toLocaleDateString('en-IN', {
                          month: 'short',
                          year: 'numeric',
                        })
                      : '—';
                    return (
                      <tr key={r.attendance_id}>
                        <td>
                          <div className="employee-cell">
                            <div className="emp-avatar">
                              {r.first_name?.[0]}{r.last_name?.[0] || ''}
                            </div>
                            <div>
                              <div className="emp-name">
                                {r.first_name} {r.last_name}
                              </div>
                              <div className="emp-email">{r.employee_code}</div>
                            </div>
                          </div>
                        </td>
                        <td>{monthLabel}</td>
                        <td>{r.working_days}</td>
                        <td><strong>{r.present_days}</strong></td>
                        <td>{r.paid_leave}</td>
                        <td>{r.unpaid_leave}</td>
                        <td>{r.overtime_hours}h</td>
                        <td>
                          <span className={`percent-badge ${getPercentClass(percent)}`}>
                            {percent}%
                          </span>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button
                              className="btn-icon btn-edit"
                              title="Edit"
                              onClick={() => handleEdit(r.attendance_id)}
                            >
                              ✏️
                            </button>
                            <button
                              className="btn-icon btn-delete"
                              title="Delete"
                              onClick={() =>
                                handleDelete(
                                  r.attendance_id,
                                  `${r.first_name} ${r.last_name}`
                                )
                              }
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <div className="pagination-info">
                Page {page} of {totalPages} • Total: {total}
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
        <AttendanceForm
          attendanceId={editingId}
          employees={employees}
          onClose={() => setModalOpen(false)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}