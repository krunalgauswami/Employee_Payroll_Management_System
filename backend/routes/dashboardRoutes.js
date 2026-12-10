// routes/dashboard.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

/* ============================================================
   GET /api/dashboard/stats
   ============================================================ */
router.get('/stats', async (req, res) => {
  try {
    // 1. Total Active Employees
    const [emp] = await db.query(
      'SELECT COUNT(*) AS total FROM employees WHERE status = "active"'
    );

    // 2. This Month Payroll (Net Salary Total)
    const [pay] = await db.query(`
      SELECT COALESCE(SUM(net_salary), 0) AS total
      FROM payroll
      WHERE MONTH(payroll_month) = MONTH(CURDATE())
        AND YEAR(payroll_month) = YEAR(CURDATE())
    `);

    // ✅ 3. APPROVED Payroll Count (pending ને બદલે)
    const [approved] = await db.query(
      'SELECT COUNT(*) AS total FROM payroll WHERE status = "approved"'
    );

    // 4. Total Bonus (YTD - This Year)
    const [bonus] = await db.query(`
      SELECT COALESCE(SUM(bonus_amount), 0) AS total
      FROM bonuses
      WHERE YEAR(bonus_month) = YEAR(CURDATE())
    `);

    // 5. New Employees (last 30 days)
    const [newEmp] = await db.query(`
      SELECT COUNT(*) AS total FROM employees
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
    `);

    res.json({
      success: true,
      data: {
        total_employees: emp[0].total || 0,
        monthly_payroll: pay[0].total || 0,
        approved_payroll: approved[0].total || 0,   // ✅ નવું નામ
        total_bonus_ytd: bonus[0].total || 0,
        new_employees: newEmp[0].total || 0,
        payroll_change: 8.5,
        approved_change: 5,   // ✅ approved માટે
        bonus_change: 15,
      },
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

/* ============================================================
   GET /api/dashboard/recent-payrolls
   ============================================================ */
router.get('/recent-payrolls', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        p.payroll_id,
        p.payroll_month,
        p.net_salary,
        p.status,
        e.first_name,
        e.last_name,
        e.employee_code
      FROM payroll p
      JOIN employees e ON e.employee_id = p.employee_id
      ORDER BY p.payroll_id DESC
      LIMIT 5
    `);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Recent payrolls error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

/* ============================================================
   GET /api/dashboard/departments
   ============================================================ */
router.get('/departments', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        d.department_id,
        d.department_name,
        COUNT(e.employee_id) AS employee_count
      FROM departments d
      LEFT JOIN employees e 
        ON e.department_id = d.department_id 
        AND e.status = 'active'
      GROUP BY d.department_id, d.department_name
      ORDER BY employee_count DESC
    `);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Departments error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;