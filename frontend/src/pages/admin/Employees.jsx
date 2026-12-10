import { useEffect, useState, useCallback } from 'react';
import api from '../../api/axios';
import EmployeeForm from '../../components/EmployeeForm';
import EmployeeView from '../../components/EmployeeView';
import BackButton from '../../components/BackButton';
import { IconSearch, IconEmployees } from '../../components/icons';
import '../../styles/admin-crud.css';

const statusColors = {
  active: 'status-paid',
  inactive: 'status-pending',
  terminated: 'status-danger',
};

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [filters, setFilters] = useState({
    search: '',
    department_id: '',
    status: '',
    limit: 10,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewingId, setViewingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/employees', {
        params: { ...filters, page },
      });
      setEmployees(data.data);
      setTotalPages(data.totalPages);
      setTotal(data.total);
    } catch (err) {
      showMsg('error', err.response?.data?.message || 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  const loadMasters = async () => {
    try {
      const [d, dg] = await Promise.all([
        api.get('/masters/departments'),
        api.get('/masters/designations'),
      ]);
      setDepartments(d.data.data);
      setDesignations(dg.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { loadEmployees(); }, [loadEmployees]);
  useEffect(() => { loadMasters(); }, []);

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 4000);
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete employee "${name}"?\nThis cannot be undone.`)) return;
    try {
      await api.delete(`/employees/${id}`);
      showMsg('success', 'Employee deleted successfully');
      loadEmployees();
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

  const handleView = (id) => {
    setViewingId(id);
    setViewOpen(true);
  };

  const handleSaved = () => {
    setModalOpen(false);
    setEditingId(null);
    showMsg('success', editingId ? 'Employee updated' : 'Employee added');
    loadEmployees();
  };

  const exportCSV = () => {
    if (employees.length === 0) {
      showMsg('error', 'No data to export');
      return;
    }

    const headers = [
      'Code', 'First Name', 'Last Name', 'Email', 'Phone',
      'Department', 'Designation', 'Joining Date', 'Status',
      'Basic Salary', 'HRA', 'Transport', 'Medical', 'Other',
    ];

    const rows = employees.map((e) => [
      e.employee_code,
      e.first_name,
      e.last_name || '',
      e.email,
      e.phone || '',
      e.department_name || '',
      e.designation_name || '',
      e.joining_date || '',
      e.status,
      e.basic_salary || 0,
      e.hra || 0,
      e.transport_allowance || 0,
      e.medical_allowance || 0,
      e.other_allowance || 0,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `employees_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();

    showMsg('success', 'Exported to CSV');
  };

  return (
    <div className="admin-dashboard">
      {/* Back Button */}
      <div style={{ marginBottom: 12 }}>
        <BackButton label="Back" />
      </div>

      {/* Page header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span className="title-icon"><IconEmployees /></span>
            Employee Master
          </h1>
          <p className="page-subtitle">
            Manage all employees — add, edit, view and delete
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn-secondary" onClick={exportCSV}>
            📥 Export CSV
          </button>
          <button className="btn-primary" onClick={handleAdd}>
            + Add Employee
          </button>
        </div>
      </div>

      {msg.text && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {/* Filters */}
      <div className="filters-bar">
        <div className="filter-search">
          <IconSearch />
          <input
            type="text"
            placeholder="Search by name, email or code..."
            value={filters.search}
            onChange={(e) => {
              setFilters({ ...filters, search: e.target.value });
              setPage(1);
            }}
          />
        </div>

        <select
          value={filters.department_id}
          onChange={(e) => {
            setFilters({ ...filters, department_id: e.target.value });
            setPage(1);
          }}
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.department_id} value={d.department_id}>
              {d.department_name}
            </option>
          ))}
        </select>

        <select
          value={filters.status}
          onChange={(e) => {
            setFilters({ ...filters, status: e.target.value });
            setPage(1);
          }}
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="terminated">Terminated</option>
        </select>

        <button
          className="btn-secondary"
          onClick={() => {
            setFilters({ search: '', department_id: '', status: '', limit: 10 });
            setPage(1);
          }}
        >
          Reset
        </button>
      </div>

      {/* Table */}
      <div className="dashboard-card">
        <div className="card-header">
          <h3>All Employees ({total})</h3>
        </div>

        {loading ? (
          <div className="loading-state">Loading...</div>
        ) : employees.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconEmployees /></div>
            <h3>No employees found</h3>
            <p>Add your first employee to get started</p>
            <button className="btn-primary" onClick={handleAdd}>
              + Add Employee
            </button>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Employee</th>
                    <th>Contact</th>
                    <th>Department</th>
                    <th>Designation</th>
                    <th>Joining Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp.employee_id}>
                      <td><code>{emp.employee_code}</code></td>
                      <td>
                        <div className="employee-cell">
                          <div className="emp-avatar">
                            {emp.photo ? (
                              <img
                                src={emp.photo}
                                alt={emp.first_name}
                                onError={(e) => {
  e.target.style.display = 'none';
  const parent = e.target.parentNode;
  if (parent) {
    parent.textContent = `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`;
  }
}}
                              />
                            ) : (
                              `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`
                            )}
                          </div>
                          <div>
                            <div className="emp-name">
                              {emp.first_name} {emp.last_name}
                            </div>
                            <div className="emp-email">{emp.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>{emp.phone || '—'}</td>
                      <td>{emp.department_name || '—'}</td>
                      <td>{emp.designation_name || '—'}</td>
                      <td>
                        {emp.joining_date
                          ? new Date(emp.joining_date).toLocaleDateString('en-IN')
                          : '—'}
                      </td>
                      <td>
                        <span className={`status-badge ${statusColors[emp.status] || 'status-pending'}`}>
                          {emp.status}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="btn-icon"
                            title="View"
                            onClick={() => handleView(emp.employee_id)}
                          >
                            👁️
                          </button>
                          <button
                            className="btn-icon btn-edit"
                            title="Edit"
                            onClick={() => handleEdit(emp.employee_id)}
                          >
                            ✏️
                          </button>
                          <button
                            className="btn-icon btn-delete"
                            title="Delete"
                            onClick={() =>
                              handleDelete(
                                emp.employee_id,
                                `${emp.first_name} ${emp.last_name}`
                              )
                            }
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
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
        <EmployeeForm
          employeeId={editingId}
          departments={departments}
          designations={designations}
          onClose={() => setModalOpen(false)}
          onSaved={handleSaved}
        />
      )}

      {viewOpen && (
        <EmployeeView
          employeeId={viewingId}
          onClose={() => setViewOpen(false)}
          onEdit={(id) => {
            setViewOpen(false);
            handleEdit(id);
          }}
        />
      )}
    </div>
  );
}