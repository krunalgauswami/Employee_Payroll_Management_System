const db = require('../config/db');

const MasterModel = {
  /* =================== DEPARTMENTS =================== */
  listDepartments: async () => {
    const [rows] = await db.query(
      `SELECT d.*, 
        (SELECT COUNT(*) FROM employees WHERE department_id = d.department_id) as employee_count
       FROM departments d ORDER BY d.department_name ASC`
    );
    return rows;
  },
  createDepartment: async ({ department_name, description, status }) => {
    const [r] = await db.query(
      'INSERT INTO departments (department_name, description, status) VALUES (?, ?, ?)',
      [department_name, description || null, status || 'active']
    );
    return r.insertId;
  },
  updateDepartment: async (id, { department_name, description, status }) => {
    await db.query(
      'UPDATE departments SET department_name=?, description=?, status=? WHERE department_id=?',
      [department_name, description, status, id]
    );
  },
  deleteDepartment: async (id) => {
    await db.query('DELETE FROM departments WHERE department_id=?', [id]);
  },

  /* =================== DESIGNATIONS =================== */
  listDesignations: async ({ department_id } = {}) => {
    let q = `SELECT dg.*, d.department_name 
             FROM designations dg 
             LEFT JOIN departments d ON d.department_id = dg.department_id`;
    const p = [];
    if (department_id) {
      q += ' WHERE dg.department_id = ?';
      p.push(department_id);
    }
    q += ' ORDER BY dg.designation_name ASC';
    const [rows] = await db.query(q, p);
    return rows;
  },
  createDesignation: async ({ designation_name, department_id, description, status }) => {
    const [r] = await db.query(
      'INSERT INTO designations (designation_name, department_id, description, status) VALUES (?, ?, ?, ?)',
      [designation_name, department_id || null, description || null, status || 'active']
    );
    return r.insertId;
  },
  updateDesignation: async (id, { designation_name, department_id, description, status }) => {
    await db.query(
      'UPDATE designations SET designation_name=?, department_id=?, description=?, status=? WHERE designation_id=?',
      [designation_name, department_id, description, status, id]
    );
  },
  deleteDesignation: async (id) => {
    await db.query('DELETE FROM designations WHERE designation_id=?', [id]);
  },

  /* =================== PAYROLL YEARS =================== */
  listYears: async () => {
    const [rows] = await db.query(
      'SELECT * FROM payroll_years ORDER BY year_value DESC'
    );
    return rows;
  },
  createYear: async ({ year_value, status }) => {
    const [r] = await db.query(
      'INSERT INTO payroll_years (year_value, status) VALUES (?, ?)',
      [year_value, status || 'active']
    );
    return r.insertId;
  },
  updateYear: async (id, { year_value, status }) => {
    await db.query(
      'UPDATE payroll_years SET year_value=?, status=? WHERE year_id=?',
      [year_value, status, id]
    );
  },
  deleteYear: async (id) => {
    await db.query('DELETE FROM payroll_years WHERE year_id=?', [id]);
  },
};

module.exports = MasterModel;