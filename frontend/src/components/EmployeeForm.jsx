import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';

const emptyForm = {
  employee_code: '',
  first_name: '',
  last_name: '',
  email: '',
  photo: '',
  phone: '',
  address: '',
  date_of_birth: '',
  joining_date: '',
  department_id: '',
  designation_id: '',
  gender: '',
  employment_type: 'full_time',
  status: 'active',
  basic_salary: '',
  hra: '',
  transport_allowance: '',
  medical_allowance: '',
  other_allowance: '',
  pf_percentage: '12',
  professional_tax: '',
};

export default function EmployeeForm({
  employeeId,
  departments,
  designations,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [filteredDesignations, setFilteredDesignations] = useState(designations);
  const fileInputRef = useRef(null);
  const isEdit = Boolean(employeeId);

  /* ---------- Load existing ---------- */
  useEffect(() => {
    if (isEdit) {
      api
        .get(`/employees/${employeeId}`)
        .then(({ data }) => {
          const e = data.data;
          setForm({
            employee_code: e.employee_code || '',
            first_name: e.first_name || '',
            last_name: e.last_name || '',
            email: e.email || '',
            photo: e.photo || '',
            phone: e.phone || '',
            address: e.address || '',
            date_of_birth: e.date_of_birth?.slice(0, 10) || '',
            joining_date: e.joining_date?.slice(0, 10) || '',
            department_id: e.department_id || '',
            designation_id: e.designation_id || '',
            gender: e.gender || '',
            employment_type: e.employment_type || 'full_time',
            status: e.status || 'active',
            basic_salary: e.basic_salary || '',
            hra: e.hra || '',
            transport_allowance: e.transport_allowance || '',
            medical_allowance: e.medical_allowance || '',
            other_allowance: e.other_allowance || '',
            pf_percentage: e.pf_percentage || '12',
            professional_tax: e.professional_tax || '',
          });
        })
        .catch((err) => setServerError(err.response?.data?.message || 'Load failed'));
    } else {
      api
        .get('/employees/next-code')
        .then(({ data }) => setForm((f) => ({ ...f, employee_code: data.code })))
        .catch(() => {});
    }
  }, [employeeId]);

  /* ---------- Filter designations ---------- */
  useEffect(() => {
    if (form.department_id) {
      setFilteredDesignations(
        designations.filter(
          (d) => String(d.department_id) === String(form.department_id)
        )
      );
    } else {
      setFilteredDesignations(designations);
    }
  }, [form.department_id, designations]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    setErrors({ ...errors, [name]: '' });
    setServerError('');
  };

  /* ---------- PHOTO UPLOAD ---------- */
  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setServerError('Photo must be less than 5MB');
      return;
    }

    if (!/image\/(jpeg|jpg|png|webp|gif)/i.test(file.type)) {
      setServerError('Only image files allowed (JPG, PNG, WEBP, GIF)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      setForm((f) => ({ ...f, photo: ev.target.result }));
    };
    reader.readAsDataURL(file);

    (async () => {
      setUploading(true);
      setServerError('');
      try {
        const formData = new FormData();
        formData.append('photo', file);

        const { data } = await api.post('/employees/upload-photo', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        const baseURL = api.defaults.baseURL.replace('/api', '');
        setForm((f) => ({ ...f, photo: `${baseURL}${data.photo}` }));
      } catch (err) {
        setServerError(err.response?.data?.message || 'Photo upload failed');
        setForm((f) => ({ ...f, photo: '' }));
      } finally {
        setUploading(false);
      }
    })();
  };

  const handleRemovePhoto = () => {
    setForm((f) => ({ ...f, photo: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  /* ---------- VALIDATION — Department & Designation REQUIRED ---------- */
  const validate = () => {
    const e = {};
    if (!form.employee_code.trim()) e.employee_code = 'Employee code required';
    if (!form.first_name.trim()) e.first_name = 'First name required';
    if (!form.email.trim()) e.email = 'Email required';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Invalid email';
    if (form.phone && !/^[0-9+\-\s()]{6,20}$/.test(form.phone))
      e.phone = 'Invalid phone';
    if (!form.joining_date) e.joining_date = 'Joining date required';

    // ✅ DEPARTMENT REQUIRED
    if (!form.department_id) e.department_id = 'Department is required';
    
    // ✅ DESIGNATION REQUIRED
    if (!form.designation_id) e.designation_id = 'Designation is required';

    if (form.basic_salary && Number(form.basic_salary) < 0)
      e.basic_salary = 'Must be positive';

    setErrors(e);

    // Scroll to first error
    if (Object.keys(e).length > 0) {
      setTimeout(() => {
        const firstErr = document.querySelector('.form-field .error');
        if (firstErr) firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }

    return Object.keys(e).length === 0;
  };

  /* ---------- Submit ---------- */
  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setServerError('');

    if (!validate()) {
      setServerError('Please fill all required fields');
      return;
    }

    setSaving(true);

    try {
      const payload = { ...form };
      Object.keys(payload).forEach((k) => {
        if (payload[k] === '') payload[k] = null;
      });

      if (isEdit) {
        await api.put(`/employees/${employeeId}`, payload);
      } else {
        await api.post('/employees', payload);
      }
      onSaved();
    } catch (err) {
      setServerError(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const initials = `${form.first_name?.[0] || ''}${form.last_name?.[0] || ''}`;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEdit ? 'Edit Employee' : 'Add New Employee'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body" noValidate>
          {serverError && <div className="alert alert-error">{serverError}</div>}

          {/* ===== PHOTO UPLOAD ===== */}
          <div className="emp-photo-preview-section">
            <div className="emp-photo-preview">
              {form.photo ? (
                <img
                  src={form.photo}
                  alt="Preview"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentNode.textContent = initials || '?';
                  }}
                />
              ) : (
                <span>{initials || '?'}</span>
              )}
              {uploading && (
                <div className="upload-loading-overlay">
                  <div className="spinner-small"></div>
                </div>
              )}
            </div>
            <div className="emp-photo-info">
              <h4>Profile Photo</h4>
              <p>Photo select karo (JPG, PNG — max 5MB)</p>
              <div className="photo-actions">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                  onChange={handlePhotoSelect}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  className="btn-photo-upload"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  {uploading ? 'Uploading...' : form.photo ? 'Change Photo' : 'Choose Photo'}
                </button>
                {form.photo && (
                  <button
                    type="button"
                    className="btn-photo-remove"
                    onClick={handleRemovePhoto}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ===== Personal Information ===== */}
          <div className="form-section">
            <h3 className="form-section-title">Personal Information</h3>

            <div className="form-grid">
              <div className="form-field">
                <label>Employee Code *</label>
                <input
                  name="employee_code"
                  value={form.employee_code}
                  onChange={onChange}
                  className={errors.employee_code ? 'error' : ''}
                />
                {errors.employee_code && <small className="err">{errors.employee_code}</small>}
              </div>

              <div className="form-field">
                <label>First Name *</label>
                <input
                  name="first_name"
                  value={form.first_name}
                  onChange={onChange}
                  className={errors.first_name ? 'error' : ''}
                />
                {errors.first_name && <small className="err">{errors.first_name}</small>}
              </div>

              <div className="form-field">
                <label>Last Name</label>
                <input name="last_name" value={form.last_name} onChange={onChange} />
              </div>

              <div className="form-field">
                <label>Email *</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={onChange}
                  className={errors.email ? 'error' : ''}
                />
                {errors.email && <small className="err">{errors.email}</small>}
              </div>

              <div className="form-field">
                <label>Phone</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={onChange}
                  className={errors.phone ? 'error' : ''}
                />
                {errors.phone && <small className="err">{errors.phone}</small>}
              </div>

              <div className="form-field">
                <label>Date of Birth</label>
                <input
                  type="date"
                  name="date_of_birth"
                  value={form.date_of_birth}
                  onChange={onChange}
                />
              </div>

              <div className="form-field">
                <label>Gender</label>
                <select name="gender" value={form.gender} onChange={onChange}>
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="form-field form-field-full">
                <label>Address</label>
                <textarea
                  name="address"
                  value={form.address}
                  onChange={onChange}
                  rows="2"
                />
              </div>
            </div>
          </div>

          {/* ===== Employment Information ===== */}
          <div className="form-section">
            <h3 className="form-section-title">Employment Information</h3>

            <div className="form-grid">
              <div className="form-field">
                <label>Joining Date *</label>
                <input
                  type="date"
                  name="joining_date"
                  value={form.joining_date}
                  onChange={onChange}
                  className={errors.joining_date ? 'error' : ''}
                />
                {errors.joining_date && <small className="err">{errors.joining_date}</small>}
              </div>

              <div className="form-field">
                <label>Department *</label>
                <select
                  name="department_id"
                  value={form.department_id}
                  onChange={onChange}
                  className={errors.department_id ? 'error' : ''}
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d.department_id} value={d.department_id}>
                      {d.department_name}
                    </option>
                  ))}
                </select>
                {errors.department_id && <small className="err">{errors.department_id}</small>}
              </div>

              <div className="form-field">
                <label>Designation *</label>
                <select
                  name="designation_id"
                  value={form.designation_id}
                  onChange={onChange}
                  className={errors.designation_id ? 'error' : ''}
                  disabled={!form.department_id}
                >
                  <option value="">
                    {!form.department_id ? 'Select Department first' : 'Select Designation'}
                  </option>
                  {filteredDesignations.map((d) => (
                    <option key={d.designation_id} value={d.designation_id}>
                      {d.designation_name}
                    </option>
                  ))}
                </select>
                {errors.designation_id && <small className="err">{errors.designation_id}</small>}
                {!form.department_id && !errors.designation_id && (
                  <small className="form-hint">Please select department first</small>
                )}
              </div>

              <div className="form-field">
                <label>Employment Type</label>
                <select
                  name="employment_type"
                  value={form.employment_type}
                  onChange={onChange}
                >
                  <option value="full_time">Full Time</option>
                  <option value="part_time">Part Time</option>
                  <option value="contract">Contract</option>
                </select>
              </div>

              <div className="form-field">
                <label>Status</label>
                <select name="status" value={form.status} onChange={onChange}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="terminated">Terminated</option>
                </select>
              </div>
            </div>
          </div>

          {/* ===== Salary Information ===== */}
          <div className="form-section">
            <h3 className="form-section-title">Salary Information</h3>

            <div className="form-grid">
              <div className="form-field">
                <label>Basic Salary</label>
                <input
                  type="number"
                  name="basic_salary"
                  value={form.basic_salary}
                  onChange={onChange}
                  placeholder="0.00"
                />
              </div>

              <div className="form-field">
                <label>HRA</label>
                <input
                  type="number"
                  name="hra"
                  value={form.hra}
                  onChange={onChange}
                  placeholder="0.00"
                />
              </div>

              <div className="form-field">
                <label>Transport Allowance</label>
                <input
                  type="number"
                  name="transport_allowance"
                  value={form.transport_allowance}
                  onChange={onChange}
                  placeholder="0.00"
                />
              </div>

              <div className="form-field">
                <label>Medical Allowance</label>
                <input
                  type="number"
                  name="medical_allowance"
                  value={form.medical_allowance}
                  onChange={onChange}
                  placeholder="0.00"
                />
              </div>

              <div className="form-field">
                <label>Other Allowance</label>
                <input
                  type="number"
                  name="other_allowance"
                  value={form.other_allowance}
                  onChange={onChange}
                  placeholder="0.00"
                />
              </div>

              <div className="form-field">
                <label>PF %</label>
                <input
                  type="number"
                  name="pf_percentage"
                  value={form.pf_percentage}
                  onChange={onChange}
                />
              </div>

              <div className="form-field">
                <label>Professional Tax</label>
                <input
                  type="number"
                  name="professional_tax"
                  value={form.professional_tax}
                  onChange={onChange}
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={saving || uploading}
            >
              {saving ? 'Saving...' : isEdit ? 'Update Employee' : 'Add Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}