import { useState, useEffect } from 'react';
import api from '../api/axios';

const empty = {
  employee_id: '',
  basic_salary: '',
  hra: '',
  transport_allowance: '',
  medical_allowance: '',
  other_allowance: '',
  pf_percentage: 12,
  professional_tax: '',
  effective_from: '',
};

export default function SalaryForm({ salaryId, employees, onClose, onSaved }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const isEdit = Boolean(salaryId);

  useEffect(() => {
    if (isEdit) {
      api.get(`/salary/${salaryId}`)
        .then(({ data }) => {
          const s = data.data;
          setForm({
            employee_id: s.employee_id,
            basic_salary: s.basic_salary || '',
            hra: s.hra || '',
            transport_allowance: s.transport_allowance || '',
            medical_allowance: s.medical_allowance || '',
            other_allowance: s.other_allowance || '',
            pf_percentage: s.pf_percentage || 12,
            professional_tax: s.professional_tax || '',
            effective_from: s.effective_from?.slice(0, 10) || '',
          });
        })
        .catch((err) => setServerError(err.response?.data?.message || 'Load failed'));
    } else {
      setForm((f) => ({
        ...f,
        effective_from: new Date().toISOString().slice(0, 10),
      }));
    }
  }, [salaryId]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: '' });
    setServerError('');
  };

  const validate = () => {
    const e = {};
    if (!form.employee_id) e.employee_id = 'Employee required';
    if (!form.basic_salary || Number(form.basic_salary) <= 0)
      e.basic_salary = 'Basic salary must be > 0';
    if (!form.effective_from) e.effective_from = 'Effective date required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setServerError('');

    try {
      if (isEdit) {
        await api.put(`/salary/${salaryId}`, form);
      } else {
        await api.post('/salary', form);
      }
      onSaved();
    } catch (err) {
      setServerError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  /* Live calc */
  const gross =
    Number(form.basic_salary || 0) +
    Number(form.hra || 0) +
    Number(form.transport_allowance || 0) +
    Number(form.medical_allowance || 0) +
    Number(form.other_allowance || 0);

  const pf = (Number(form.basic_salary || 0) * Number(form.pf_percentage || 12)) / 100;
  const pt = Number(form.professional_tax || 0);
  const net = gross - pf - pt;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEdit ? 'Edit Salary Structure' : 'Add Salary Structure'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit} noValidate>
          {serverError && <div className="alert alert-error">{serverError}</div>}

          <div className="form-grid">
            {/* Employee (only on add) */}
            <div className="form-field form-field-full">
              <label>Employee *</label>
              {isEdit ? (
                <input
                  value={
                    employees.find((e) => String(e.employee_id) === String(form.employee_id))
                      ? `${employees.find((e) => String(e.employee_id) === String(form.employee_id)).employee_code} — ${employees.find((e) => String(e.employee_id) === String(form.employee_id)).first_name}`
                      : 'Employee'
                  }
                  disabled
                />
              ) : (
                <select
                  name="employee_id"
                  value={form.employee_id}
                  onChange={onChange}
                  className={errors.employee_id ? 'error' : ''}
                >
                  <option value="">Select Employee</option>
                  {employees.map((emp) => (
                    <option key={emp.employee_id} value={emp.employee_id}>
                      {emp.employee_code} — {emp.first_name} {emp.last_name || ''}
                    </option>
                  ))}
                </select>
              )}
              {errors.employee_id && <small className="err">{errors.employee_id}</small>}
            </div>

            {/* Earnings */}
            <div className="form-field">
              <label>Basic Salary *</label>
              <input type="number" name="basic_salary" value={form.basic_salary} onChange={onChange} className={errors.basic_salary ? 'error' : ''} />
              {errors.basic_salary && <small className="err">{errors.basic_salary}</small>}
            </div>
            <div className="form-field">
              <label>HRA</label>
              <input type="number" name="hra" value={form.hra} onChange={onChange} />
            </div>
            <div className="form-field">
              <label>Transport Allowance</label>
              <input type="number" name="transport_allowance" value={form.transport_allowance} onChange={onChange} />
            </div>
            <div className="form-field">
              <label>Medical Allowance</label>
              <input type="number" name="medical_allowance" value={form.medical_allowance} onChange={onChange} />
            </div>
            <div className="form-field">
              <label>Other Allowance</label>
              <input type="number" name="other_allowance" value={form.other_allowance} onChange={onChange} />
            </div>

            {/* Deductions */}
            <div className="form-field">
              <label>PF %</label>
              <input type="number" name="pf_percentage" value={form.pf_percentage} onChange={onChange} />
            </div>
            <div className="form-field">
              <label>Professional Tax</label>
              <input type="number" name="professional_tax" value={form.professional_tax} onChange={onChange} />
            </div>
            <div className="form-field">
              <label>Effective From *</label>
              <input
                type="date"
                name="effective_from"
                value={form.effective_from}
                onChange={onChange}
                className={errors.effective_from ? 'error' : ''}
              />
              {errors.effective_from && <small className="err">{errors.effective_from}</small>}
            </div>

            {/* Preview */}
            <div className="form-field form-field-full">
              <div style={{
                background: '#f8fafc',
                border: '1.5px solid #e2e8f0',
                borderRadius: 10,
                padding: 16,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: 8 }}>
                  <span>Gross Salary:</span>
                  <strong>₹{gross.toLocaleString('en-IN')}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: 8, color: '#dc2626' }}>
                  <span>PF ({form.pf_percentage}%):</span>
                  <span>-₹{pf.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: 12, color: '#dc2626' }}>
                  <span>Professional Tax:</span>
                  <span>-₹{pt.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.05rem', paddingTop: 12, borderTop: '2px solid #1e6ce0', color: '#059669' }}>
                  <strong>Net Salary:</strong>
                  <strong>₹{net.toLocaleString('en-IN')}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Update' : 'Add Salary'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}