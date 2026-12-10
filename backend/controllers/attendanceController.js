const AttendanceModel = require('../models/attendanceModel');

/* ---------- LIST ---------- */
exports.list = async (req, res) => {
  try {
    const result = await AttendanceModel.getAll(req.query);
    res.json(result);
  } catch (err) {
    console.error('Attendance list error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ---------- GET ONE ---------- */
exports.getOne = async (req, res) => {
  try {
    const att = await AttendanceModel.getById(req.params.id);
    if (!att) return res.status(404).json({ message: 'Attendance not found' });
    res.json({ data: att });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ---------- CREATE ---------- */
exports.create = async (req, res) => {
  try {
    const id = await AttendanceModel.create(req.body);
    res.status(201).json({ message: 'Attendance recorded', attendance_id: id });
  } catch (err) {
    console.error('Create attendance error:', err);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Attendance already exists for this employee and month',
      });
    }
    res.status(500).json({ message: err.message });
  }
};

/* ---------- UPDATE ---------- */
exports.update = async (req, res) => {
  try {
    const att = await AttendanceModel.getById(req.params.id);
    if (!att) return res.status(404).json({ message: 'Attendance not found' });

    await AttendanceModel.update(req.params.id, req.body);
    res.json({ message: 'Attendance updated' });
  } catch (err) {
    console.error('Update attendance error:', err);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Attendance already exists for this employee and month',
      });
    }
    res.status(500).json({ message: err.message });
  }
};

/* ---------- DELETE ---------- */
exports.remove = async (req, res) => {
  try {
    await AttendanceModel.remove(req.params.id);
    res.json({ message: 'Attendance deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ---------- STATS ---------- */
exports.stats = async (req, res) => {
  try {
    const data = await AttendanceModel.getStats(req.query);
    res.json({ data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};