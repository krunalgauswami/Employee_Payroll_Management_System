const db = require('../config/db');

/* ============================================================
   SALARY REPORT
   ============================================================ */
exports.salaryReport = async (req, res) => {
  try {
    const { month, year, department_id } = req.query;

    let where = "WHERE p.status IN ('approved','paid')";
    const params = [];

    if (month && year) {
      where += ' AND MONTH(p.payroll_month)=? AND YEAR(p.payroll_month)=?';
      params.push(month, year);
    }
    if (department_id) {
      where += ' AND e.department_id = ?';
      params.push(department_id);
    }

    const [rows] = await db.query(
      `SELECT 
        p.payroll_id,
        p.payroll_month,
        p.basic_salary,
        p.gross_salary,
        p.total_deductions,
        p.net_salary,
        p.status,
        e.employee_id,
        e.employee_code,
        e.first_name,
        e.last_name,
        e.photo,
        COALESCE(d.department_name, '—') as department_name
       FROM payroll p
       JOIN employees e ON e.employee_id = p.employee_id
       LEFT JOIN departments d ON d.department_id = e.department_id
       ${where}
       ORDER BY p.payroll_month DESC, e.first_name ASC`,
      params
    );

    res.json({ data: rows });
  } catch (err) {
    console.error('salaryReport error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   TDS REPORT
   ============================================================ */
exports.tdsReport = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT 
        pd.deduction_id,
        pd.deduction_amount,
        pd.deduction_type,
        p.payroll_month,
        e.employee_id,
        e.employee_code,
        e.first_name,
        e.last_name,
        e.photo,
        COALESCE(d.department_name, '—') as department_name
       FROM payroll_deductions pd
       JOIN payroll p ON p.payroll_id = pd.payroll_id
       JOIN employees e ON e.employee_id = p.employee_id
       LEFT JOIN departments d ON d.department_id = e.department_id
       WHERE pd.deduction_type LIKE '%TDS%'
         AND pd.deduction_amount > 0
       ORDER BY p.payroll_month DESC, e.first_name ASC`
    );

    res.json({ data: rows });
  } catch (err) {
    console.error('tdsReport error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   BONUS REPORT
   ============================================================ */
exports.bonusReport = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT 
        b.bonus_id,
        b.bonus_type,
        b.bonus_amount,
        b.bonus_month,
        b.reason,
        b.status,
        e.employee_id,
        e.employee_code,
        e.first_name,
        e.last_name,
        e.photo,
        COALESCE(d.department_name, '—') as department_name
       FROM bonuses b
       JOIN employees e ON e.employee_id = b.employee_id
       LEFT JOIN departments d ON d.department_id = e.department_id
       ORDER BY b.bonus_month DESC, e.first_name ASC`
    );

    res.json({ data: rows });
  } catch (err) {
    console.error('bonusReport error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   INCREMENT REPORT
   ============================================================ */
exports.incrementReport = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT 
        i.increment_id,
        i.old_salary,
        i.increment_amount,
        i.increment_percentage,
        i.new_salary,
        i.effective_date,
        i.reason,
        i.status,
        e.employee_id,
        e.employee_code,
        e.first_name,
        e.last_name,
        e.photo,
        COALESCE(d.department_name, '—') as department_name
       FROM increments i
       JOIN employees e ON e.employee_id = i.employee_id
       LEFT JOIN departments d ON d.department_id = e.department_id
       ORDER BY i.effective_date DESC, e.first_name ASC`
    );

    res.json({ data: rows });
  } catch (err) {
    console.error('incrementReport error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   PAYROLL ANALYSIS
   ============================================================ */
exports.analysis = async (req, res) => {
  try {
    const [monthly] = await db.query(
      `SELECT 
        DATE_FORMAT(payroll_month, '%Y-%m') as month_label,
        COUNT(*) as total_records,
        COALESCE(SUM(gross_salary),0) as gross,
        COALESCE(SUM(net_salary),0) as net
       FROM payroll
       GROUP BY DATE_FORMAT(payroll_month, '%Y-%m')
       ORDER BY month_label DESC
       LIMIT 12`
    );

    const [byDept] = await db.query(
      `SELECT 
        d.department_name,
        COUNT(DISTINCT e.employee_id) as employee_count,
        COALESCE(SUM(p.net_salary),0) as total_salary
       FROM departments d
       LEFT JOIN employees e ON e.department_id = d.department_id
       LEFT JOIN payroll p ON p.employee_id = e.employee_id
       GROUP BY d.department_id, d.department_name
       ORDER BY total_salary DESC`
    );

    res.json({ monthly, byDept });
  } catch (err) {
    console.error('analysis error:', err);
    res.status(500).json({ message: err.message });
  }
};