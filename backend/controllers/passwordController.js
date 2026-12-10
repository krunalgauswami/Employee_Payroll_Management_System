const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../config/db');

/* ---------- FORGOT PASSWORD ---------- */
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const [rows] = await db.query(
      'SELECT user_id, name, email FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (rows.length === 0) {
      return res.json({
        message: 'If an account exists, a reset link has been sent.',
      });
    }

    const user = rows[0];
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30);

    await db.query('DELETE FROM password_resets WHERE user_id = ?', [user.user_id]);
    await db.query(
      'INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)',
      [user.user_id, token, expiresAt]
    );

    const resetLink = `http://localhost:5173/reset-password/${token}`;
    console.log('🔐 PASSWORD RESET LINK:', resetLink);

    return res.json({
      message: 'If an account exists, a reset link has been sent.',
      devResetLink: resetLink,
      devToken: token,
    });
  } catch (err) {
    console.error('forgotPassword error:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/* ---------- RESET PASSWORD ---------- */
exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const [rows] = await db.query(
      `SELECT user_id, expires_at FROM password_resets WHERE token = ? LIMIT 1`,
      [token]
    );

    if (rows.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired reset link' });
    }

    const record = rows[0];

    if (new Date(record.expires_at) < new Date()) {
      await db.query('DELETE FROM password_resets WHERE token = ?', [token]);
      return res.status(400).json({ message: 'Reset link expired. Please request again.' });
    }

    const hashed = await bcrypt.hash(password, 10);
    await db.query('UPDATE users SET password = ? WHERE user_id = ?', [
      hashed,
      record.user_id,
    ]);
    await db.query('DELETE FROM password_resets WHERE token = ?', [token]);

    return res.json({ message: 'Password reset successfully. You can now login.' });
  } catch (err) {
    console.error('resetPassword error:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};