const db = require('../config/db');

const AttendanceModel = {
  /* ---------- LIST ---------- */
  getAll: async ({ search, month, year, employee_id, page = 1, limit = 10 }) => {
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1';
    const params = [];

    if (search) {
      where += ` AND (e.first_name LIKE ? OR e.last_name LIKE ? OR e.employee_code LIKE ?)`;
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    if (employee_id) {
      where += ' AND a.employee_id = ?';
      params.push(employee_id);
    }
    if (month && year) {
      // attendance_month stores as first day of month (DATE)
      where += ' AND MONTH(a.attendance_month) = ? AND YEAR(a.attendance_month) = ?';
      params.push(month, year);
    }

    const [rows] = await db.query(
      `SELECT 
         a.attendance_id, a.employee_id, a.attendance_month,
         a.working_days, a.present_days, a.paid_leave, a.unpaid_leave,
         a.overtime_hours, a.created_at, a.updated_at,
         e.employee_code, e.first_name, e.last_name,
         d.department_name
       FROM attendance a
       JOIN employees e ON e.employee_id = a.employee_id
       LEFT JOIN departments d ON d.department_id = e.department_id
       ${where}
       ORDER BY a.attendance_month DESC, e.first_name ASC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) as total 
       FROM attendance a 
       JOIN employees e ON e.employee_id = a.employee_id 
       ${where}`,
      params
    );

    return {
      data: rows,
      total: countRows[0].total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(countRows[0].total / limit),
    };
  },

  /* ---------- GET BY ID ---------- */
  getById: async (id) => {
    const [rows] = await db.query(
      `SELECT a.*, e.first_name, e.last_name, e.employee_code
       FROM attendance a
       JOIN employees e ON e.employee_id = a.employee_id
       WHERE a.attendance_id = ? LIMIT 1`,
      [id]
    );
    return rows[0];
  },

  /* ---------- CREATE ---------- */
  create: async (data) => {
    // Convert YYYY-MM to YYYY-MM-01 (first day)
    const attendanceMonth = `${data.attendance_month}-01`;

    const [result] = await db.query(
      `INSERT INTO attendance 
       (employee_id, attendance_month, working_days, present_days,
        paid_leave, unpaid_leave, overtime_hours)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.employee_id,
        attendanceMonth,
        data.working_days || 0,
        data.present_days || 0,
        data.paid_leave || 0,
        data.unpaid_leave || 0,
        data.overtime_hours || 0,
      ]
    );
    return result.insertId;
  },

  /* ---------- UPDATE ---------- */
  update: async (id, data) => {
    const attendanceMonth = `${data.attendance_month}-01`;

    await db.query(
      `UPDATE attendance SET 
        employee_id=?, attendance_month=?, working_days=?, present_days=?,
        paid_leave=?, unpaid_leave=?, overtime_hours=?
       WHERE attendance_id=?`,
      [
        data.employee_id,
        attendanceMonth,
        data.working_days || 0,
        data.present_days || 0,
        data.paid_leave || 0,
        data.unpaid_leave || 0,
        data.overtime_hours || 0,
        id,
      ]
    );
  },

  /* ---------- DELETE ---------- */
  remove: async (id) => {
    await db.query('DELETE FROM attendance WHERE attendance_id = ?', [id]);
  },

  /* ---------- STATS (Dashboard) ---------- */
  getStats: async ({ month, year }) => {
    let where = 'WHERE 1=1';
    const params = [];
    if (month && year) {
      where += ' AND MONTH(attendance_month) = ? AND YEAR(attendance_month) = ?';
      params.push(month, year);
    }

    const [rows] = await db.query(
      `SELECT 
         COUNT(*) as total_records,
         COALESCE(SUM(working_days), 0) as total_working,
         COALESCE(SUM(present_days), 0) as total_present,
         COALESCE(SUM(paid_leave), 0) as total_paid_leave,
         COALESCE(SUM(unpaid_leave), 0) as total_unpaid_leave,
         COALESCE(SUM(overtime_hours), 0) as total_overtime
       FROM attendance ${where}`,
      params
    );
    return rows[0];
  },
};

module.exports = AttendanceModel;