const db = require('../config/db');

const EmployeeModel = {
  /* ============================================================
     LIST with filters + pagination
     ============================================================ */
  getAll: async ({ search, department_id, status, page = 1, limit = 10 }) => {
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1';
    const params = [];

    if (search) {
      where += ' AND (e.first_name LIKE ? OR e.last_name LIKE ? OR e.email LIKE ? OR e.employee_code LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }
    if (department_id) {
      where += ' AND e.department_id = ?';
      params.push(department_id);
    }
    if (status) {
      where += ' AND e.status = ?';
      params.push(status);
    }

    const [rows] = await db.query(
      `SELECT 
         e.employee_id, e.employee_code, e.first_name, e.last_name,
         e.email, e.photo, e.phone, e.address, e.date_of_birth, e.joining_date,
         e.department_id, e.designation_id, e.gender, e.employment_type,
         e.status, e.created_at,
         d.department_name, dg.designation_name,
         ss.basic_salary, ss.hra, ss.transport_allowance,
         ss.medical_allowance, ss.other_allowance
       FROM employees e
       LEFT JOIN departments d ON d.department_id = e.department_id
       LEFT JOIN designations dg ON dg.designation_id = e.designation_id
       LEFT JOIN salary_structures ss 
         ON ss.employee_id = e.employee_id AND ss.status = 'active'
       ${where}
       ORDER BY e.employee_id DESC
       LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );

    const [countRows] = await db.query(
      `SELECT COUNT(*) as total FROM employees e ${where}`,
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

  /* ============================================================
     GET BY ID
     ============================================================ */
  getById: async (id) => {
    const [rows] = await db.query(
      `SELECT 
         e.*, d.department_name, dg.designation_name,
         ss.salary_structure_id, ss.basic_salary, ss.hra, ss.transport_allowance,
         ss.medical_allowance, ss.other_allowance, ss.pf_percentage,
         ss.professional_tax, ss.effective_from
       FROM employees e
       LEFT JOIN departments d ON d.department_id = e.department_id
       LEFT JOIN designations dg ON dg.designation_id = e.designation_id
       LEFT JOIN salary_structures ss 
         ON ss.employee_id = e.employee_id AND ss.status = 'active'
       WHERE e.employee_id = ? LIMIT 1`,
      [id]
    );
    return rows[0];
  },

  /* ============================================================
     CREATE
     ============================================================ */
  create: async (data) => {
    // ✅ Backend validation
    if (!data.department_id) {
      throw new Error('Department is required');
    }
    if (!data.designation_id) {
      throw new Error('Designation is required');
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      // 1. Employee insert
      const [empResult] = await conn.query(
        `INSERT INTO employees 
         (employee_code, first_name, last_name, email, photo, phone, address,
          date_of_birth, joining_date, department_id, designation_id,
          gender, employment_type, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.employee_code,
          data.first_name,
          data.last_name || null,
          data.email,
          data.photo || null,
          data.phone || null,
          data.address || null,
          data.date_of_birth || null,
          data.joining_date,
          data.department_id || null,
          data.designation_id || null,
          data.gender || null,
          data.employment_type || 'full_time',
          data.status || 'active',
        ]
      );

      const employee_id = empResult.insertId;

      // 2. Salary structure insert (optional)
      if (data.basic_salary && Number(data.basic_salary) > 0) {
        await conn.query(
          `INSERT INTO salary_structures 
           (employee_id, basic_salary, hra, transport_allowance,
            medical_allowance, other_allowance, pf_percentage,
            professional_tax, effective_from, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
          [
            employee_id,
            data.basic_salary || 0,
            data.hra || 0,
            data.transport_allowance || 0,
            data.medical_allowance || 0,
            data.other_allowance || 0,
            data.pf_percentage || 12,
            data.professional_tax || 0,
            data.joining_date,
          ]
        );
      }

      await conn.commit();
      return employee_id;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  /* ============================================================
     UPDATE
     ============================================================ */
  update: async (id, data) => {
    // ✅ Backend validation
    if (!data.department_id) {
      throw new Error('Department is required');
    }
    if (!data.designation_id) {
      throw new Error('Designation is required');
    }

    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      await conn.query(
        `UPDATE employees SET 
          employee_code=?, first_name=?, last_name=?, email=?, photo=?, phone=?,
          address=?, date_of_birth=?, joining_date=?, department_id=?,
          designation_id=?, gender=?, employment_type=?, status=?
         WHERE employee_id=?`,
        [
          data.employee_code,
          data.first_name,
          data.last_name || null,
          data.email,
          data.photo || null,
          data.phone || null,
          data.address || null,
          data.date_of_birth || null,
          data.joining_date,
          data.department_id || null,
          data.designation_id || null,
          data.gender || null,
          data.employment_type || 'full_time',
          data.status || 'active',
          id,
        ]
      );

      // Update salary structure
      if (data.basic_salary && Number(data.basic_salary) > 0) {
        const [existing] = await conn.query(
          `SELECT salary_structure_id FROM salary_structures 
           WHERE employee_id = ? AND status = 'active' LIMIT 1`,
          [id]
        );

        if (existing.length > 0) {
          await conn.query(
            `UPDATE salary_structures SET 
              basic_salary=?, hra=?, transport_allowance=?, 
              medical_allowance=?, other_allowance=?, pf_percentage=?, 
              professional_tax=?
             WHERE salary_structure_id=?`,
            [
              data.basic_salary || 0,
              data.hra || 0,
              data.transport_allowance || 0,
              data.medical_allowance || 0,
              data.other_allowance || 0,
              data.pf_percentage || 12,
              data.professional_tax || 0,
              existing[0].salary_structure_id,
            ]
          );
        } else {
          await conn.query(
            `INSERT INTO salary_structures 
             (employee_id, basic_salary, hra, transport_allowance, 
              medical_allowance, other_allowance, pf_percentage,
              professional_tax, effective_from, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
            [
              id,
              data.basic_salary || 0,
              data.hra || 0,
              data.transport_allowance || 0,
              data.medical_allowance || 0,
              data.other_allowance || 0,
              data.pf_percentage || 12,
              data.professional_tax || 0,
              data.joining_date,
            ]
          );
        }
      }

      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  /* ============================================================
     DELETE
     ============================================================ */
  remove: async (id) => {
    await db.query('DELETE FROM employees WHERE employee_id = ?', [id]);
  },

  /* ============================================================
     NEXT EMPLOYEE CODE
     ============================================================ */
  getNextCode: async () => {
    const [rows] = await db.query(
      `SELECT employee_code FROM employees 
       WHERE employee_code LIKE 'EMP%' 
       ORDER BY employee_id DESC LIMIT 1`
    );
    if (rows.length === 0) return 'EMP001';
    const num = parseInt(rows[0].employee_code.replace('EMP', ''), 10);
    return `EMP${String(num + 1).padStart(3, '0')}`;
  },
};

module.exports = EmployeeModel;