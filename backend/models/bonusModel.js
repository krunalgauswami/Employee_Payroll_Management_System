const db = require('../config/db');

const BonusModel = {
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
      where += ' AND b.status = ?';
      params.push(status);
    }
    if (month && year) {
      where += ' AND MONTH(b.bonus_month)=? AND YEAR(b.bonus_month)=?';
      params.push(month, year);
    }

    const [rows] = await db.query(
      `SELECT b.*, e.first_name, e.last_name, e.employee_code, e.photo,
              d.department_name
       FROM bonuses b
       JOIN employees e ON e.employee_id = b.employee_id
       LEFT JOIN departments d ON d.department_id = e.department_id
       ${where}
       ORDER BY b.bonus_month DESC, b.bonus_id DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );

    const [count] = await db.query(
      `SELECT COUNT(*) as total FROM bonuses b
       JOIN employees e ON e.employee_id = b.employee_id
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
    const [r] = await db.query('SELECT * FROM bonuses WHERE bonus_id=?', [id]);
    return r[0];
  },

  create: async (d) => {
    const [r] = await db.query(
      `INSERT INTO bonuses 
        (employee_id, bonus_type, bonus_amount, bonus_month, reason, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        d.employee_id,
        d.bonus_type,
        d.bonus_amount,
        d.bonus_month,
        d.reason || null,
        d.status || 'pending',
      ]
    );
    return r.insertId;
  },

  /* ============ UPDATE ============ */
  update: async (id, d) => {
    console.log('📝 Model update called:');
    console.log('   id:', id);
    console.log('   employee_id:', d.employee_id);
    console.log('   bonus_month:', d.bonus_month);
    console.log('   bonus_amount:', d.bonus_amount);

    const [result] = await db.query(
      `UPDATE bonuses SET 
        employee_id=?, bonus_type=?, bonus_amount=?, bonus_month=?, reason=?, status=?
       WHERE bonus_id=?`,
      [
        d.employee_id,
        d.bonus_type,
        d.bonus_amount,
        d.bonus_month,
        d.reason || null,
        d.status || 'pending',
        id,
      ]
    );

    console.log('✅ Rows affected:', result.affectedRows);
    return result.affectedRows;
  },

  remove: async (id) => {
    await db.query('DELETE FROM bonuses WHERE bonus_id=?', [id]);
  },

  getStats: async () => {
    const [r] = await db.query(
      `SELECT 
        COUNT(*) as total_count,
        COALESCE(SUM(bonus_amount),0) as total_amount,
        SUM(CASE WHEN status='approved' THEN 1 ELSE 0 END) as approved_count,
        SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END) as paid_count,
        SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending_count
       FROM bonuses`
    );
    return r[0];
  },
};

module.exports = BonusModel;