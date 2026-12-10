import { useState, useEffect } from 'react';
import api from '../api/axios';

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const emptyForm = {
  employee_id: '',
  attendance_month: '',
  working_days: 26,
  present_days: '',
  paid_leave: 0,
  unpaid_leave: 0,
  overtime_hours: 0,
};

export default function AttendanceForm({
  attendanceId,
  employees,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const isEdit = Boolean(attendanceId);

  /* ---------- Load existing ---------- */
  useEffect(() => {
    if (isEdit) {
      api.get(`/attendance/${attendanceId}`).then(({ data }) => {
        const a = data.data;
        const monthStr = a.attendance_month
          ? new Date(a.attendance_month).toISOString().slice(0, 7)
          : '';
        setForm({
          employee_id: a.employee_id || '',
          attendance_month: monthStr,
          working_days: a.working_days || 0,
          present_days: a.present_days || 0,
          paid_leave: a.paid_leave || 0,
          unpaid_leave: a.unpaid_leave || 0,
          overtime_hours: a.overtime_hours || 0,
        });
      }).catch((err) => {
        setServerError(err.response?.data?.message || 'Load failed');
      });
    } else {
      // Default month = current month
      const d = new Date();
      const monthStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      setForm((f) => ({ ...f, attendance_month: monthStr }));
    }
  }, [attendanceId]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: '' });
    setServerError('');
  };

  /* ---------- Auto-calculate unpaid leave ---------- */
  const autoCalcUnpaid = () => {
    const working = Number(form.working_days) || 0;
    const present = Number(form.present_days) || 0;
    const paid = Number(form.paid_leave) || 0;
    const unpaid = Math.max(0, working - present - paid);
    setForm({ ...form, unpaid_leave: unpaid });
  };

  /* ---------- Validation ---------- */
  const validate = () => {
    const e = {};
    if (!form.employee_id) e.employee_id = 'Employee required';
    if (!form.attendance_month) e.attendance_month = 'Month required';
    if (Number(form.working_days) < 0) e.working_days = 'Must be ≥ 0';
    if (Number(form.present_days) < 0) e.present_days = 'Must be ≥ 0';
    if (Number(form.present_days) > Number(form.working_days))
      e.present_days = 'Cannot exceed working days';
    if (Number(form.overtime_hours) < 0) e.overtime_hours = 'Must be ≥ 0';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  /* ---------- Submit ---------- */
  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setServerError('');

    try {
      if (isEdit) {
        await api.put(`/attendance/${attendanceId}`, form);
      } else {
        await api.post('/attendance', form);
      }
      onSaved();
    } catch (err) {
      setServerError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  /* ---------- Live preview ---------- */
  const percent =
    Number(form.working_days) > 0
      ? Math.round((Number(form.present_days) / Number(form.working_days)) * 100)
      : 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEdit ? 'Edit Attendance' : 'Add Attendance'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body" noValidate>
          {serverError && <div className="alert alert-error">{serverError}</div>}

          <div className="form-grid">
            {/* Employee */}
            <div className="form-field form-field-full">
              <label>Employee *</label>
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
              {errors.employee_id && <small className="err">{errors.employee_id}</small>}
            </div>

            {/* Month */}
            <div className="form-field form-field-full">
              <label>Attendance Month *</label>
              <input
                type="month"
                name="attendance_month"
                value={form.attendance_month}
                onChange={onChange}
                className={errors.attendance_month ? 'error' : ''}
              />
              {errors.attendance_month && <small className="err">{errors.attendance_month}</small>}
            </div>

            {/* Working Days */}
            <div className="form-field">
              <label>Working Days *</label>
              <input
                type="number"
                name="working_days"
                value={form.working_days}
                onChange={onChange}
                min="0"
                max="31"
                className={errors.working_days ? 'error' : ''}
              />
              {errors.working_days && <small className="err">{errors.working_days}</small>}
            </div>

            {/* Present Days */}
            <div className="form-field">
              <label>Present Days *</label>
              <input
                type="number"
                name="present_days"
                value={form.present_days}
                onChange={onChange}
                min="0"
                max="31"
                className={errors.present_days ? 'error' : ''}
              />
              {errors.present_days && <small className="err">{errors.present_days}</small>}
            </div>

            {/* Paid Leave */}
            <div className="form-field">
              <label>Paid Leave</label>
              <input
                type="number"
                name="paid_leave"
                value={form.paid_leave}
                onChange={onChange}
                min="0"
              />
            </div>

            {/* Unpaid Leave */}
            <div className="form-field">
              <label>Unpaid Leave</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="number"
                  name="unpaid_leave"
                  value={form.unpaid_leave}
                  onChange={onChange}
                  min="0"
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={autoCalcUnpaid}
                  title="Auto-calculate unpaid = working - present - paid"
                  style={{ whiteSpace: 'nowrap', fontSize: '0.78rem', padding: '8px 12px' }}
                >
                  Auto
                </button>
              </div>
            </div>

            {/* Overtime */}
            <div className="form-field form-field-full">
              <label>Overtime Hours</label>
              <input
                type="number"
                name="overtime_hours"
                value={form.overtime_hours}
                onChange={onChange}
                min="0"
                step="0.5"
              />
            </div>

            {/* Live Preview */}
            <div className="form-field form-field-full">
              <div className="attendance-preview">
                <div>
                  <div className="att-prev-label">Attendance %</div>
                  <div className="att-prev-value">{percent}%</div>
                </div>
                <div className="att-prev-bar">
                  <div
                    className="att-prev-fill"
                    style={{ width: `${Math.min(100, percent)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Update' : 'Add Attendance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}