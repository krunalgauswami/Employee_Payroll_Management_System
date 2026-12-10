const db = require('../config/db');

/* ============================================================
   DEPARTMENTS
   ============================================================ */

exports.listDepartments = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT d.*, 
        (SELECT COUNT(*) FROM employees WHERE department_id = d.department_id) as employee_count
       FROM departments d 
       ORDER BY d.department_name ASC`
    );
    res.json({ data: rows });
  } catch (err) {
    console.error('listDepartments error:', err);
    res.status(500).json({ message: err.message });
  }
};

exports.createDepartment = async (req, res) => {
  try {
    const { department_name, description, status } = req.body;
    if (!department_name || !department_name.trim()) {
      return res.status(400).json({ message: 'Department name required' });
    }
    const [r] = await db.query(
      'INSERT INTO departments (department_name, description, status) VALUES (?, ?, ?)',
      [department_name.trim(), description || null, status || 'active']
    );
    res.status(201).json({ message: 'Department created', id: r.insertId });
  } catch (err) {
    console.error('createDepartment error:', err);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Department already exists' });
    }
    res.status(500).json({ message: err.message });
  }
};

exports.updateDepartment = async (req, res) => {
  try {
    const { department_name, description, status } = req.body;
    if (!department_name || !department_name.trim()) {
      return res.status(400).json({ message: 'Department name required' });
    }
    await db.query(
      'UPDATE departments SET department_name=?, description=?, status=? WHERE department_id=?',
      [department_name.trim(), description || null, status || 'active', req.params.id]
    );
    res.json({ message: 'Department updated' });
  } catch (err) {
    console.error('updateDepartment error:', err);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Department name already exists' });
    }
    res.status(500).json({ message: err.message });
  }
};

exports.deleteDepartment = async (req, res) => {
  try {
    await db.query('DELETE FROM departments WHERE department_id=?', [req.params.id]);
    res.json({ message: 'Department deleted' });
  } catch (err) {
    console.error('deleteDepartment error:', err);
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        message: 'Cannot delete: employees are assigned to this department',
      });
    }
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   DESIGNATIONS
   ============================================================ */

exports.listDesignations = async (req, res) => {
  try {
    const { department_id } = req.query;
    let query = `
      SELECT dg.*, d.department_name 
      FROM designations dg 
      LEFT JOIN departments d ON d.department_id = dg.department_id
    `;
    const params = [];
    if (department_id) {
      query += ' WHERE dg.department_id = ?';
      params.push(department_id);
    }
    query += ' ORDER BY dg.designation_name ASC';
    const [rows] = await db.query(query, params);
    res.json({ data: rows });
  } catch (err) {
    console.error('listDesignations error:', err);
    res.status(500).json({ message: err.message });
  }
};

exports.createDesignation = async (req, res) => {
  try {
    const { designation_name, department_id, description, status } = req.body;
    if (!designation_name || !designation_name.trim()) {
      return res.status(400).json({ message: 'Designation name required' });
    }
    const [r] = await db.query(
      `INSERT INTO designations 
        (designation_name, department_id, description, status) 
       VALUES (?, ?, ?, ?)`,
      [
        designation_name.trim(),
        department_id || null,
        description || null,
        status || 'active',
      ]
    );
    res.status(201).json({ message: 'Designation created', id: r.insertId });
  } catch (err) {
    console.error('createDesignation error:', err);
    res.status(500).json({ message: err.message });
  }
};

exports.updateDesignation = async (req, res) => {
  try {
    const { designation_name, department_id, description, status } = req.body;
    if (!designation_name || !designation_name.trim()) {
      return res.status(400).json({ message: 'Designation name required' });
    }
    await db.query(
      `UPDATE designations SET 
        designation_name=?, department_id=?, description=?, status=? 
       WHERE designation_id=?`,
      [
        designation_name.trim(),
        department_id || null,
        description || null,
        status || 'active',
        req.params.id,
      ]
    );
    res.json({ message: 'Designation updated' });
  } catch (err) {
    console.error('updateDesignation error:', err);
    res.status(500).json({ message: err.message });
  }
};

exports.deleteDesignation = async (req, res) => {
  try {
    await db.query('DELETE FROM designations WHERE designation_id=?', [req.params.id]);
    res.json({ message: 'Designation deleted' });
  } catch (err) {
    console.error('deleteDesignation error:', err);
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        message: 'Cannot delete: employees are assigned to this designation',
      });
    }
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   PAYROLL YEARS (with financial year format 2026-2027)
   ============================================================ */

exports.listYears = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM payroll_years ORDER BY year_value DESC'
    );
    res.json({ data: rows });
  } catch (err) {
    console.error('listYears error:', err);
    res.status(500).json({ message: err.message });
  }
};

exports.createYear = async (req, res) => {
  try {
    const { year_value, start_date, end_date, status } = req.body;
    if (!year_value) {
      return res.status(400).json({ message: 'Year is required' });
    }

    const yearNum = Number(year_value);
    const yearLabel = `${yearNum}-${yearNum + 1}`;
    const startDate = start_date || `${yearNum}-04-01`;
    const endDate = end_date || `${yearNum + 1}-03-31`;

    const [r] = await db.query(
      `INSERT INTO payroll_years 
        (year_value, year_label, start_date, end_date, status) 
       VALUES (?, ?, ?, ?, ?)`,
      [yearNum, yearLabel, startDate, endDate, status || 'active']
    );
    res.status(201).json({ message: 'Year created', id: r.insertId });
  } catch (err) {
    console.error('createYear error:', err);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Year already exists' });
    }
    res.status(500).json({ message: err.message });
  }
};

exports.updateYear = async (req, res) => {
  try {
    const { year_value, start_date, end_date, status } = req.body;
    if (!year_value) {
      return res.status(400).json({ message: 'Year is required' });
    }

    const yearNum = Number(year_value);
    const yearLabel = `${yearNum}-${yearNum + 1}`;
    const startDate = start_date || `${yearNum}-04-01`;
    const endDate = end_date || `${yearNum + 1}-03-31`;

    await db.query(
      `UPDATE payroll_years SET 
        year_value=?, year_label=?, start_date=?, end_date=?, status=?
       WHERE year_id=?`,
      [yearNum, yearLabel, startDate, endDate, status || 'active', req.params.id]
    );
    res.json({ message: 'Year updated' });
  } catch (err) {
    console.error('updateYear error:', err);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Year already exists' });
    }
    res.status(500).json({ message: err.message });
  }
};

exports.deleteYear = async (req, res) => {
  try {
    await db.query('DELETE FROM payroll_years WHERE year_id=?', [req.params.id]);
    res.json({ message: 'Year deleted' });
  } catch (err) {
    console.error('deleteYear error:', err);
    res.status(500).json({ message: err.message });
  }
};