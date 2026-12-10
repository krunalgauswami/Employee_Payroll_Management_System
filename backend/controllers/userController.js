const multer = require('multer');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const db = require('../config/db');

/* ============================================================
   PHOTO UPLOAD SETUP — 10MB limit
   ============================================================ */
const uploadDir = path.join(__dirname, '..', 'uploads', 'users');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `user_${Date.now()}_${Math.round(Math.random() * 1E9)}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },   // ✅ 10MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|gif/i;
    const extOk = allowed.test(path.extname(file.originalname));
    const mimeOk = allowed.test(file.mimetype);
    if (extOk && mimeOk) return cb(null, true);
    cb(new Error('Only image files are allowed (jpg, png, webp, gif)'));
  },
});

/* ============================================================
   GET PROFILE
   ============================================================ */
exports.getProfile = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT user_id, name, email, phone, role, status, photo, created_at
       FROM users WHERE user_id = ? LIMIT 1`,
      [req.user.user_id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user: rows[0] });
  } catch (err) {
    console.error('getProfile error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   UPDATE PROFILE
   ============================================================ */
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }
    await db.query(
      'UPDATE users SET name = ?, phone = ? WHERE user_id = ?',
      [name.trim(), phone || null, req.user.user_id]
    );
    const [rows] = await db.query(
      'SELECT user_id, name, email, phone, role, status, photo FROM users WHERE user_id = ?',
      [req.user.user_id]
    );
    res.json({ message: 'Profile updated successfully', user: rows[0] });
  } catch (err) {
    console.error('updateProfile error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   UPLOAD PHOTO
   ============================================================ */
exports.uploadPhoto = [
  upload.single('photo'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }
      const fileUrl = `/uploads/users/${req.file.filename}`;
      await db.query(
        'UPDATE users SET photo = ? WHERE user_id = ?',
        [fileUrl, req.user.user_id]
      );
      res.json({
        message: 'Photo uploaded successfully',
        photo: fileUrl,
      });
    } catch (err) {
      console.error('uploadPhoto error:', err);
      res.status(500).json({ message: err.message });
    }
  },
];

/* ============================================================
   CHANGE PASSWORD
   ============================================================ */
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Both passwords required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password min 6 characters' });
    }
    const [rows] = await db.query(
      'SELECT password FROM users WHERE user_id = ?',
      [req.user.user_id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    const isMatch = await bcrypt.compare(currentPassword, rows[0].password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    const hashed = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password = ? WHERE user_id = ?', [
      hashed,
      req.user.user_id,
    ]);
    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    console.error('changePassword error:', err);
    res.status(500).json({ message: err.message });
  }
};