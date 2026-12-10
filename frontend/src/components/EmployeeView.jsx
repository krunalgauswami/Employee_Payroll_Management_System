import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function EmployeeView({ employeeId, onClose, onEdit }) {
  const [emp, setEmp] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/employees/${employeeId}`)
      .then(({ data }) => setEmp(data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [employeeId]);

  if (loading) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
          <div className="loading-state" style={{ padding: 60 }}>Loading...</div>
        </div>
      </div>
    );
  }

  if (!emp) return null;

  const initials = `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`;

  const gross =
    Number(emp.basic_salary || 0) +
    Number(emp.hra || 0) +
    Number(emp.transport_allowance || 0) +
    Number(emp.medical_allowance || 0) +
    Number(emp.other_allowance || 0);

  const pf = (Number(emp.basic_salary || 0) * Number(emp.pf_percentage || 12)) / 100;
  const pt = Number(emp.professional_tax || 0);
  const net = gross - pf - pt;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Employee Profile</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {/* Header with Photo */}
          <div className="emp-profile-header">
            <div className="emp-profile-avatar">
              {emp.photo ? (
                <img
                  src={emp.photo}
                  alt={emp.first_name}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentNode.textContent = initials;
                  }}
                />
              ) : (
                initials
              )}
            </div>
            <div>
              <h2 className="emp-profile-name">
                {emp.first_name} {emp.last_name}
              </h2>
              <p className="emp-profile-code">
                <code>{emp.employee_code}</code>
                <span className={`status-badge ${emp.status === 'active' ? 'status-paid' : 'status-pending'}`}>
                  {emp.status}
                </span>
              </p>
              <p className="emp-profile-role">
                {emp.designation_name || 'No designation'}
                {emp.department_name && ` • ${emp.department_name}`}
              </p>
            </div>
          </div>

          {/* Personal Info */}
          <div className="profile-section">
            <h3 className="profile-section-title">📋 Personal Information</h3>
            <div className="profile-grid">
              <div className="profile-item">
                <label>Email</label>
                <span>{emp.email}</span>
              </div>
              <div className="profile-item">
                <label>Phone</label>
                <span>{emp.phone || '—'}</span>
              </div>
              <div className="profile-item">
                <label>Date of Birth</label>
                <span>
                  {emp.date_of_birth
                    ? new Date(emp.date_of_birth).toLocaleDateString('en-IN')
                    : '—'}
                </span>
              </div>
              <div className="profile-item">
                <label>Gender</label>
                <span style={{ textTransform: 'capitalize' }}>{emp.gender || '—'}</span>
              </div>
              <div className="profile-item profile-item-full">
                <label>Address</label>
                <span>{emp.address || '—'}</span>
              </div>
            </div>
          </div>

          {/* Employment Info */}
          <div className="profile-section">
            <h3 className="profile-section-title">💼 Employment Information</h3>
            <div className="profile-grid">
              <div className="profile-item">
                <label>Department</label>
                <span>{emp.department_name || '—'}</span>
              </div>
              <div className="profile-item">
                <label>Designation</label>
                <span>{emp.designation_name || '—'}</span>
              </div>
              <div className="profile-item">
                <label>Joining Date</label>
                <span>
                  {emp.joining_date
                    ? new Date(emp.joining_date).toLocaleDateString('en-IN')
                    : '—'}
                </span>
              </div>
              <div className="profile-item">
                <label>Employment Type</label>
                <span style={{ textTransform: 'capitalize' }}>
                  {emp.employment_type?.replace('_', ' ') || '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Salary Info */}
          {emp.basic_salary > 0 && (
            <div className="profile-section">
              <h3 className="profile-section-title">💰 Salary Information</h3>
              <div className="salary-summary">
                <div className="salary-row">
                  <span>Basic Salary</span>
                  <span>₹{Number(emp.basic_salary).toLocaleString('en-IN')}</span>
                </div>
                <div className="salary-row">
                  <span>HRA</span>
                  <span>₹{Number(emp.hra || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="salary-row">
                  <span>Transport Allowance</span>
                  <span>₹{Number(emp.transport_allowance || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="salary-row">
                  <span>Medical Allowance</span>
                  <span>₹{Number(emp.medical_allowance || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="salary-row">
                  <span>Other Allowance</span>
                  <span>₹{Number(emp.other_allowance || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="salary-row salary-divider">
                  <span><strong>Gross Salary</strong></span>
                  <span><strong>₹{gross.toLocaleString('en-IN')}</strong></span>
                </div>
                <div className="salary-row deduction">
                  <span>PF ({emp.pf_percentage || 12}%)</span>
                  <span>₹{pf.toFixed(2)}</span>
                </div>
                <div className="salary-row deduction">
                  <span>Professional Tax</span>
                  <span>₹{pt.toLocaleString('en-IN')}</span>
                </div>
                <div className="salary-row salary-total">
                  <span><strong>Net Salary</strong></span>
                  <span><strong>₹{net.toLocaleString('en-IN')}</strong></span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Close</button>
          <button className="btn-primary" onClick={() => onEdit(emp.employee_id)}>
            ✏️ Edit Employee
          </button>
        </div>
      </div>
    </div>
  );
}