const IncrementModel = require('../models/incrementModel');

exports.list = async (req, res) => {
  try {
    const r = await IncrementModel.getAll(req.query);
    res.json(r);
  } catch (err) {
    console.error('increment list error:', err);
    res.status(500).json({ message: err.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const r = await IncrementModel.getById(req.params.id);
    if (!r) return res.status(404).json({ message: 'Not found' });
    res.json({ data: r });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const id = await IncrementModel.create(req.body);
    res.status(201).json({ message: 'Increment added', id });
  } catch (err) {
    console.error('create increment error:', err);
    res.status(500).json({ message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    await IncrementModel.update(req.params.id, req.body);
    res.json({ message: 'Updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await IncrementModel.remove(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.stats = async (req, res) => {
  try {
    const r = await IncrementModel.getStats();
    res.json({ data: r });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};