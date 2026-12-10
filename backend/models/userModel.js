const db = require('../config/db');

const UserModel = {
  /* ============================================================
     FIND BY EMAIL (for login)
     ============================================================ */
  findByEmail: async (email) => {
    const [rows] = await db.query(
      `SELECT user_id, name, email, password, phone, role, status, photo, created_at
       FROM users 
       WHERE email = ? 
       LIMIT 1`,
      [email]
    );
    return rows[0];
  },

  /* ============================================================
     FIND BY ID (for /auth/me)
     ============================================================ */
  findById: async (user_id) => {
    const [rows] = await db.query(
      `SELECT user_id, name, email, phone, role, status, photo, created_at
       FROM users 
       WHERE user_id = ? 
       LIMIT 1`,
      [user_id]
    );
    return rows[0];
  },

  /* ============================================================
     GET LINKED EMPLOYEE (for employee role)
     ============================================================ */
  getLinkedEmployee: async (user_id) => {
    const [rows] = await db.query(
      `SELECT 
        e.employee_id, 
        e.employee_code, 
        e.first_name, 
        e.last_name,
        e.email,
        e.phone,
        e.joining_date,
        e.department_id,
        e.designation_id,
        d.department_name,
        dg.designation_name
       FROM employees e
       LEFT JOIN departments d ON d.department_id = e.department_id
       LEFT JOIN designations dg ON dg.designation_id = e.designation_id
       WHERE e.user_id = ? 
       LIMIT 1`,
      [user_id]
    );
    return rows[0];
  },

  /* ============================================================
     CREATE USER
     ============================================================ */
  create: async ({ name, email, password, role = 'employee', phone = null }) => {
    const [result] = await db.query(
      `INSERT INTO users (name, email, password, role, phone, status)
       VALUES (?, ?, ?, ?, ?, 'active')`,
      [name, email, password, role, phone]
    );
    return result.insertId;
  },

  /* ============================================================
     UPDATE USER PHOTO
     ============================================================ */
  updatePhoto: async (user_id, photo) => {
    const [result] = await db.query(
      `UPDATE users SET photo = ? WHERE user_id = ?`,
      [photo, user_id]
    );
    return result.affectedRows;
  },

  /* ============================================================
     UPDATE USER PROFILE (name, phone)
     ============================================================ */
  updateProfile: async (user_id, { name, phone }) => {
    const [result] = await db.query(
      `UPDATE users SET name = ?, phone = ? WHERE user_id = ?`,
      [name, phone || null, user_id]
    );
    return result.affectedRows;
  },

  /* ============================================================
     UPDATE PASSWORD
     ============================================================ */
  updatePassword: async (user_id, hashedPassword) => {
    const [result] = await db.query(
      `UPDATE users SET password = ? WHERE user_id = ?`,
      [hashedPassword, user_id]
    );
    return result.affectedRows;
  },

  /* ============================================================
     GET PASSWORD HASH (for change password verify)
     ============================================================ */
  getPassword: async (user_id) => {
    const [rows] = await db.query(
      `SELECT password FROM users WHERE user_id = ? LIMIT 1`,
      [user_id]
    );
    return rows[0]?.password || null;
  },
};

module.exports = UserModel;