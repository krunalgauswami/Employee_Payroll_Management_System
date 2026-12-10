const PayrollModel = require('../models/payrollModel');
const db = require('../config/db');

/* ============================================================
   LIST
   ============================================================ */
exports.list = async (req, res) => {
  try {
    const r = await PayrollModel.getAll(req.query);
    res.json(r);
  } catch (err) {
    console.error('payroll list error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   GET ONE
   ============================================================ */
exports.getOne = async (req, res) => {
  try {
    const r = await PayrollModel.getById(req.params.id);
    if (!r) return res.status(404).json({ message: 'Not found' });
    res.json({ data: r });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   CREATE
   ============================================================ */
exports.create = async (req, res) => {
  try {
    const id = await PayrollModel.create(req.body);
    res.status(201).json({ message: 'Payroll saved', id });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ message: 'Payroll already exists for this month' });
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   UPDATE
   ============================================================ */
exports.update = async (req, res) => {
  try {
    await PayrollModel.update(req.params.id, req.body);
    res.json({ message: 'Updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   UPDATE STATUS — FIXED with logging
   ============================================================ */
exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    console.log('\n═══════════════════════════════════════════');
    console.log('🔵 UPDATE PAYROLL STATUS');
    console.log('Payroll ID:', id);
    console.log('New Status:', status);
    console.log('User ID:', req.user?.user_id);
    console.log('═══════════════════════════════════════════');

    /* ---------- Validate status ---------- */
    const validStatuses = ['draft', 'calculated', 'verified', 'approved', 'paid'];
    if (!status || !validStatuses.includes(status)) {
      console.log('❌ Invalid status:', status);
      return res.status(400).json({
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
    }

    /* ---------- Check if exists ---------- */
    const [existing] = await db.query(
      'SELECT payroll_id, status FROM payroll WHERE payroll_id = ?',
      [id]
    );

    if (existing.length === 0) {
      console.log('❌ Payroll record not found');
      return res.status(404).json({ message: 'Payroll record not found' });
    }

    console.log('📋 Old status:', existing[0].status);

    /* ---------- Update status ---------- */
    const [result] = await db.query(
      `UPDATE payroll SET 
        status = ?, 
        processed_by = ?, 
        processed_at = NOW()
       WHERE payroll_id = ?`,
      [status, req.user?.user_id || null, id]
    );

    console.log('✅ Rows affected:', result.affectedRows);

    /* ---------- Get updated record ---------- */
    const [updated] = await db.query(
      'SELECT payroll_id, status, processed_at FROM payroll WHERE payroll_id = ?',
      [id]
    );

    console.log('✅ Updated record:', updated[0]);
    console.log('═══════════════════════════════════════════\n');

    return res.json({
      message: 'Status updated successfully',
      data: updated[0],
    });
  } catch (err) {
    console.error('❌ Update status error:', err);
    return res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   DELETE
   ============================================================ */
exports.remove = async (req, res) => {
  try {
    await PayrollModel.remove(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   STATS
   ============================================================ */
exports.stats = async (req, res) => {
  try {
    const r = await PayrollModel.getStats(req.query);
    res.json({ data: r });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   PROCESS PAYROLL
   ============================================================ */
exports.process = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const { month, year } = req.body;
    const monthDate = `${year}-${String(month).padStart(2, '0')}-01`;

    console.log('\n🔵 PROCESS PAYROLL');
    console.log('Month:', month, 'Year:', year);
    console.log('Month Date:', monthDate);

    await conn.beginTransaction();

    /* ---------- Get all active employees with salary structure ---------- */
    const [employees] = await conn.query(
      `SELECT e.employee_id, e.first_name, e.last_name,
              ss.basic_salary, ss.hra, ss.transport_allowance,
              ss.medical_allowance, ss.other_allowance, ss.pf_percentage,
              ss.professional_tax
       FROM employees e
       LEFT JOIN salary_structures ss 
         ON ss.employee_id = e.employee_id AND ss.status = 'active'
       WHERE e.status = 'active'`
    );

    console.log('Total active employees:', employees.length);

    let processed = 0;
    let skipped = 0;

    for (const emp of employees) {
      /* Skip if no salary structure */
      if (!emp.basic_salary || Number(emp.basic_salary) === 0) {
        skipped++;
        continue;
      }

      /* Check if payroll already exists */
      const [existing] = await conn.query(
        'SELECT payroll_id FROM payroll WHERE employee_id=? AND payroll_month=?',
        [emp.employee_id, monthDate]
      );
      if (existing.length > 0) {
        skipped++;
        continue;
      }

      /* Get bonuses */
      const [bonuses] = await conn.query(
        `SELECT COALESCE(SUM(bonus_amount),0) as total
         FROM bonuses 
         WHERE employee_id=? AND MONTH(bonus_month)=? AND YEAR(bonus_month)=?
           AND status IN ('approved','paid')`,
        [emp.employee_id, month, year]
      );
      const bonusAmount = Number(bonuses[0].total || 0);

      /* Calculate */
      const basic = Number(emp.basic_salary) || 0;
      const hra = Number(emp.hra) || 0;
      const transport = Number(emp.transport_allowance) || 0;
      const medical = Number(emp.medical_allowance) || 0;
      const other = Number(emp.other_allowance) || 0;
      const gross = basic + hra + transport + medical + other + bonusAmount;

      const pf = (basic * Number(emp.pf_percentage || 12)) / 100;
      const profTax = Number(emp.professional_tax) || 0;
      const tds = basic > 50000 ? basic * 0.05 : 0;
      const totalDed = pf + profTax + tds;
      const net = gross - totalDed;

      /* Insert payroll */
      const [payResult] = await conn.query(
        `INSERT INTO payroll 
          (employee_id, payroll_month, basic_salary, gross_salary,
           total_earnings, total_deductions, net_salary, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'draft')`,
        [emp.employee_id, monthDate, basic, gross, gross, totalDed, net]
      );
      const payrollId = payResult.insertId;

      /* Insert earnings */
      const earnings = [
        ['Basic Salary', basic],
        ['HRA', hra],
        ['Transport Allowance', transport],
        ['Medical Allowance', medical],
        ['Other Allowance', other],
      ];
      if (bonusAmount > 0) earnings.push(['Bonus', bonusAmount]);

      for (const [type, amt] of earnings) {
        if (amt > 0) {
          await conn.query(
            'INSERT INTO payroll_earnings (payroll_id, earning_type, earning_amount) VALUES (?, ?, ?)',
            [payrollId, type, amt]
          );
        }
      }

      /* Insert deductions */
      const deductions = [
        ['PF', pf],
        ['Professional Tax', profTax],
        ['TDS', tds],
      ];
      for (const [type, amt] of deductions) {
        if (amt > 0) {
          await conn.query(
            'INSERT INTO payroll_deductions (payroll_id, deduction_type, deduction_amount) VALUES (?, ?, ?)',
            [payrollId, type, amt]
          );
        }
      }

      processed++;
    }

    await conn.commit();

    console.log('✅ Processed:', processed);
    console.log('⏭️ Skipped:', skipped);
    console.log('🔵 PROCESS PAYROLL END\n');

    return res.json({
      message: `Payroll processed for ${processed} employees (${skipped} skipped)`,
      processed,
      skipped,
    });
  } catch (err) {
    await conn.rollback();
    console.error('🔥 Process payroll error:', err);
    return res.status(500).json({ message: err.message });
  } finally {
    conn.release();
  }
};