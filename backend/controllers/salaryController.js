const db = require('../config/db');

/* ==================== LIST ALL ==================== */
exports.getAll = async (req, res) => {
  try {
    const { department_id, status, search } = req.query;

    let where = "WHERE 1=1";
    const params = [];

    if (department_id) {
      where += " AND e.department_id = ?";
      params.push(department_id);
    }
    if (status) {
      where += " AND e.status = ?";
      params.push(status);
    }
    if (search) {
      where += " AND (e.first_name LIKE ? OR e.last_name LIKE ? OR e.employee_code LIKE ?)";
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    const [rows] = await db.query(
      `SELECT 
        e.employee_id, e.employee_code, e.first_name, e.last_name, e.email, e.photo,
        e.department_id, e.designation_id, e.status as emp_status,
        COALESCE(d.department_name, '—') as department_name,
        COALESCE(dg.designation_name, '—') as designation_name,
        ss.salary_structure_id,
        COALESCE(ss.basic_salary, 0) as basic_salary, 
        COALESCE(ss.hra, 0) as hra, 
        COALESCE(ss.transport_allowance, 0) as transport_allowance,
        COALESCE(ss.medical_allowance, 0) as medical_allowance, 
        COALESCE(ss.other_allowance, 0) as other_allowance,
        COALESCE(ss.pf_percentage, 12) as pf_percentage, 
        COALESCE(ss.professional_tax, 0) as professional_tax,
        (COALESCE(ss.basic_salary,0) + COALESCE(ss.hra,0) + 
         COALESCE(ss.transport_allowance,0) + COALESCE(ss.medical_allowance,0) +
         COALESCE(ss.other_allowance,0)) as gross_salary
       FROM employees e
       LEFT JOIN departments d ON d.department_id = e.department_id
       LEFT JOIN designations dg ON dg.designation_id = e.designation_id
       LEFT JOIN salary_structures ss 
         ON ss.employee_id = e.employee_id AND ss.status = 'active'
       ${where}
       ORDER BY e.first_name ASC`,
      params
    );
    res.json({ data: rows });
  } catch (err) {
    console.error('salary list error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ==================== MY SALARY ==================== */
exports.getMySalary = async (req, res) => {
  try {
    const [emp] = await db.query(
      'SELECT employee_id FROM employees WHERE user_id = ?',
      [req.user.user_id]
    );
    if (emp.length === 0) return res.json({ data: null });

    const [rows] = await db.query(
      `SELECT 
        e.employee_id, e.employee_code, e.first_name, e.last_name,
        ss.*,
        (COALESCE(ss.basic_salary,0) + COALESCE(ss.hra,0) + 
         COALESCE(ss.transport_allowance,0) + COALESCE(ss.medical_allowance,0) +
         COALESCE(ss.other_allowance,0)) as gross_salary
       FROM employees e
       LEFT JOIN salary_structures ss 
         ON ss.employee_id = e.employee_id AND ss.status = 'active'
       WHERE e.employee_id = ?`,
      [emp[0].employee_id]
    );
    res.json({ data: rows[0] || null });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ==================== GET ONE ==================== */
exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT ss.*, e.first_name, e.last_name, e.employee_code
       FROM salary_structures ss
       JOIN employees e ON e.employee_id = ss.employee_id
       WHERE ss.salary_structure_id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Not found' });
    res.json({ data: rows[0] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ==================== CREATE ==================== */
exports.create = async (req, res) => {
  try {
    const {
      employee_id, basic_salary, hra, transport_allowance,
      medical_allowance, other_allowance, pf_percentage,
      professional_tax, effective_from,
    } = req.body;

    if (!employee_id || !basic_salary || !effective_from) {
      return res.status(400).json({ 
        message: 'Employee, basic salary and effective date required' 
      });
    }

    const [existing] = await db.query(
      `SELECT salary_structure_id FROM salary_structures 
       WHERE employee_id = ? AND status = 'active'`,
      [employee_id]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: 'Salary structure already exists. Please edit the existing one.',
      });
    }

    const [r] = await db.query(
      `INSERT INTO salary_structures 
        (employee_id, basic_salary, hra, transport_allowance,
         medical_allowance, other_allowance, pf_percentage,
         professional_tax, effective_from, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
      [
        employee_id,
        basic_salary || 0,
        hra || 0,
        transport_allowance || 0,
        medical_allowance || 0,
        other_allowance || 0,
        pf_percentage || 12,
        professional_tax || 0,
        effective_from,
      ]
    );
    res.status(201).json({ message: 'Salary structure created', id: r.insertId });
  } catch (err) {
    console.error('create salary error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ==================== UPDATE ==================== */
exports.update = async (req, res) => {
  try {
    const {
      basic_salary, hra, transport_allowance,
      medical_allowance, other_allowance, pf_percentage,
      professional_tax, effective_from,
    } = req.body;

    await db.query(
      `UPDATE salary_structures SET 
        basic_salary=?, hra=?, transport_allowance=?,
        medical_allowance=?, other_allowance=?, pf_percentage=?,
        professional_tax=?, effective_from=?
       WHERE salary_structure_id=?`,
      [
        basic_salary || 0,
        hra || 0,
        transport_allowance || 0,
        medical_allowance || 0,
        other_allowance || 0,
        pf_percentage || 12,
        professional_tax || 0,
        effective_from,
        req.params.id,
      ]
    );
    res.json({ message: 'Salary structure updated' });
  } catch (err) {
    console.error('update salary error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ==================== DELETE ==================== */
exports.remove = async (req, res) => {
  try {
    await db.query(
      'DELETE FROM salary_structures WHERE salary_structure_id = ?',
      [req.params.id]
    );
    res.json({ message: 'Salary structure deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};