const db = require('../config/db');

const IncrementModel = {
  getAll: async ({ search, status, page = 1, limit = 10 }) => {
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1';
    const params = [];

    if (search) {
      where += ' AND (e.first_name LIKE ? OR e.last_name LIKE ? OR e.employee_code LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (status) {
      where += ' AND i.status = ?';
      params.push(status);
    }

    const [rows] = await db.query(
      `SELECT i.*, e.first_name, e.last_name, e.employee_code, d.department_name
       FROM increments i
       JOIN employees e ON e.employee_id = i.employee_id
       LEFT JOIN departments d ON d.department_id = e.department_id
       ${where}
       ORDER BY i.effective_date DESC, i.increment_id DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );

    const [count] = await db.query(
      `SELECT COUNT(*) as total FROM increments i
       JOIN employees e ON e.employee_id = i.employee_id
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
    const [r] = await db.query('SELECT * FROM increments WHERE increment_id=?', [id]);
    return r[0];
  },

  create: async (d) => {
    const [r] = await db.query(
      `INSERT INTO increments 
        (employee_id, old_salary, increment_percentage, increment_amount,
         new_salary, effective_date, reason, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        d.employee_id,
        d.old_salary,
        d.increment_percentage || 0,
        d.increment_amount,
        d.new_salary,
        d.effective_date,
        d.reason || null,
        d.status || 'pending',
      ]
    );
    return r.insertId;
  },

  update: async (id, d) => {
    await db.query(
      `UPDATE increments SET 
        employee_id=?, old_salary=?, increment_percentage=?, increment_amount=?,
        new_salary=?, effective_date=?, reason=?, status=?
       WHERE increment_id=?`,
      [
        d.employee_id,
        d.old_salary,
        d.increment_percentage,
        d.increment_amount,
        d.new_salary,
        d.effective_date,
        d.reason,
        d.status,
        id,
      ]
    );
  },

  remove: async (id) => {
    await db.query('DELETE FROM increments WHERE increment_id=?', [id]);
  },

  getStats: async () => {
    const [r] = await db.query(
      `SELECT 
        COUNT(*) as total_count,
        COALESCE(SUM(increment_amount),0) as total_amount,
        SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) as approved_count,
        SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending_count
       FROM increments`
    );
    return r[0];
  },
};

module.exports = IncrementModel;