const db = require('../config/db');

const PayrollModel = {
  getAll: async ({ search, status, month, year, page = 1, limit = 10 }) => {
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1';
    const params = [];

    if (search) {
      where += ' AND (e.first_name LIKE ? OR e.last_name LIKE ? OR e.employee_code LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (status) {
      where += ' AND p.status = ?';
      params.push(status);
    }
    if (month && year) {
      where += ' AND MONTH(p.payroll_month)=? AND YEAR(p.payroll_month)=?';
      params.push(month, year);
    }

    const [rows] = await db.query(
      `SELECT p.*, e.first_name, e.last_name, e.employee_code, d.department_name
       FROM payroll p
       JOIN employees e ON e.employee_id = p.employee_id
       LEFT JOIN departments d ON d.department_id = e.department_id
       ${where}
       ORDER BY p.payroll_month DESC, p.payroll_id DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );

    const [count] = await db.query(
      `SELECT COUNT(*) as total FROM payroll p
       JOIN employees e ON e.employee_id = p.employee_id
       ${where}`,
      params
    );

    return {
      data: rows,
      total: count[0].total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(count[0].total / limit),
    };
  },

  getById: async (id) => {
    const [rows] = await db.query(
      `SELECT p.*, e.first_name, e.last_name, e.employee_code, e.email,
              d.department_name, dg.designation_name
       FROM payroll p
       JOIN employees e ON e.employee_id = p.employee_id
       LEFT JOIN departments d ON d.department_id = e.department_id
       LEFT JOIN designations dg ON dg.designation_id = e.designation_id
       WHERE p.payroll_id=?`,
      [id]
    );
    if (rows.length === 0) return null;

    const [earnings] = await db.query(
      'SELECT * FROM payroll_earnings WHERE payroll_id=?',
      [id]
    );
    const [deductions] = await db.query(
      'SELECT * FROM payroll_deductions WHERE payroll_id=?',
      [id]
    );

    return { ...rows[0], earnings, deductions };
  },

  create: async (d) => {
    const [r] = await db.query(
      `INSERT INTO payroll 
        (employee_id, payroll_month, basic_salary, gross_salary,
         total_earnings, total_deductions, net_salary, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        d.employee_id,
        d.payroll_month,
        d.basic_salary || 0,
        d.gross_salary || 0,
        d.total_earnings || 0,
        d.total_deductions || 0,
        d.net_salary || 0,
        d.status || 'draft',
      ]
    );
    return r.insertId;
  },

  update: async (id, d) => {
    await db.query(
      `UPDATE payroll SET 
        basic_salary=?, gross_salary=?, total_earnings=?, 
        total_deductions=?, net_salary=?, status=?
       WHERE payroll_id=?`,
      [
        d.basic_salary,
        d.gross_salary,
        d.total_earnings,
        d.total_deductions,
        d.net_salary,
        d.status,
        id,
      ]
    );
  },

  updateStatus: async (id, status, userId) => {
    await db.query(
      `UPDATE payroll SET status=?, processed_by=?, processed_at=NOW()
       WHERE payroll_id=?`,
      [status, userId, id]
    );
  },

  remove: async (id) => {
    await db.query('DELETE FROM payroll WHERE payroll_id=?', [id]);
  },

  getStats: async ({ month, year } = {}) => {
    let where = 'WHERE 1=1';
    const params = [];
    if (month && year) {
      where += ' AND MONTH(payroll_month)=? AND YEAR(payroll_month)=?';
      params.push(month, year);
    }

    const [r] = await db.query(
      `SELECT 
        COUNT(*) as total_records,
        COALESCE(SUM(net_salary),0) as total_net,
        COALESCE(SUM(gross_salary),0) as total_gross,
        SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END) as paid_count,
        SUM(CASE WHEN status='draft' THEN 1 ELSE 0 END) as draft_count,
        SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) as approved_count
       FROM payroll ${where}`,
      params
    );
    return r[0];
  },
};

module.exports = PayrollModel;