const BonusModel = require('../models/bonusModel');
const db = require('../config/db');

/* ============ LIST ============ */
exports.list = async (req, res) => {
  try {
    const r = await BonusModel.getAll(req.query);
    res.json(r);
  } catch (err) {
    console.error('bonus list error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ============ GET ONE ============ */
exports.getOne = async (req, res) => {
  try {
    const r = await BonusModel.getById(req.params.id);
    if (!r) return res.status(404).json({ message: 'Not found' });
    res.json({ data: r });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ============ CREATE ============ */
exports.create = async (req, res) => {
  try {
    const { employee_id, bonus_month } = req.body;

    if (!employee_id || !bonus_month) {
      return res.status(400).json({
        message: 'Employee and bonus month are required',
      });
    }

    // Check duplicate
    const [existing] = await db.query(
      `SELECT bonus_id FROM bonuses 
       WHERE employee_id = ? AND bonus_month = ? LIMIT 1`,
      [employee_id, bonus_month]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: 'Bonus already exists for this employee and month',
      });
    }

    const id = await BonusModel.create(req.body);
    res.status(201).json({ message: 'Bonus added', id });
  } catch (err) {
    console.error('Create bonus error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ============ UPDATE ============ */
exports.update = async (req, res) => {
  try {
    const { id } = req.params;

    console.log('\n═══════════════════════════════');
    console.log('🔵 UPDATE BONUS:', id);
    console.log('Body:', req.body);
    console.log('═══════════════════════════════');

    // Check if exists
    const existing = await BonusModel.getById(id);
    if (!existing) {
      console.log('❌ Bonus not found');
      return res.status(404).json({ message: 'Bonus not found' });
    }

    // Validate required
    if (!req.body.employee_id) {
      return res.status(400).json({ message: 'Employee is required' });
    }
    if (!req.body.bonus_amount) {
      return res.status(400).json({ message: 'Bonus amount is required' });
    }
    if (!req.body.bonus_month) {
      return res.status(400).json({ message: 'Bonus month is required' });
    }

    const affectedRows = await BonusModel.update(id, req.body);

    console.log('✅ Rows affected:', affectedRows);
    console.log('═══════════════════════════════\n');

    res.json({
      message: 'Bonus updated successfully',
      id,
    });
  } catch (err) {
    console.error('❌ Update bonus error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ============ DELETE ============ */
exports.remove = async (req, res) => {
  try {
    await BonusModel.remove(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ============ STATS ============ */
exports.stats = async (req, res) => {
  try {
    const r = await BonusModel.getStats();
    res.json({ data: r });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};