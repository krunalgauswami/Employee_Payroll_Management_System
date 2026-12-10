const multer = require('multer');
const path = require('path');
const fs = require('fs');
const EmployeeModel = require('../models/employeeModel');

/* ============================================================
   PHOTO UPLOAD SETUP — 10MB limit
   ============================================================ */
const uploadDir = path.join(__dirname, '..', 'uploads', 'employees');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `emp_${Date.now()}_${Math.round(Math.random() * 1E9)}${ext}`;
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
    cb(new Error('Only image files are allowed'));
  },
});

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
      const fileUrl = `/uploads/employees/${req.file.filename}`;
      res.json({
        message: 'Photo uploaded successfully',
        photo: fileUrl,
      });
    } catch (err) {
      console.error('Upload photo error:', err);
      res.status(500).json({ message: err.message });
    }
  },
];

/* ============================================================
   LIST
   ============================================================ */
exports.list = async (req, res) => {
  try {
    const result = await EmployeeModel.getAll(req.query);
    res.json(result);
  } catch (err) {
    console.error('Employee list error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   GET ONE
   ============================================================ */
exports.getOne = async (req, res) => {
  try {
    const emp = await EmployeeModel.getById(req.params.id);
    if (!emp) return res.status(404).json({ message: 'Employee not found' });
    res.json({ data: emp });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   NEXT CODE
   ============================================================ */
exports.nextCode = async (req, res) => {
  try {
    const code = await EmployeeModel.getNextCode();
    res.json({ code });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   CREATE
   ============================================================ */
exports.create = async (req, res) => {
  try {
    const id = await EmployeeModel.create(req.body);
    res.status(201).json({ message: 'Employee created', employee_id: id });
  } catch (err) {
    console.error('Create employee error:', err);
    if (err.message === 'Department is required' || err.message === 'Designation is required') {
      return res.status(400).json({ message: err.message });
    }
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Employee code or email already exists',
      });
    }
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   UPDATE
   ============================================================ */
exports.update = async (req, res) => {
  try {
    const emp = await EmployeeModel.getById(req.params.id);
    if (!emp) return res.status(404).json({ message: 'Employee not found' });

    await EmployeeModel.update(req.params.id, req.body);
    res.json({ message: 'Employee updated' });
  } catch (err) {
    console.error('Update employee error:', err);
    if (err.message === 'Department is required' || err.message === 'Designation is required') {
      return res.status(400).json({ message: err.message });
    }
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Employee code or email already exists',
      });
    }
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   DELETE
   ============================================================ */
exports.remove = async (req, res) => {
  try {
    await EmployeeModel.remove(req.params.id);
    res.json({ message: 'Employee deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};