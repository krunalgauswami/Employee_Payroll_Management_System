const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

/* ============================================================
   MIDDLEWARE — 10MB body limit
   ============================================================ */
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Serve uploaded files (static)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

/* ============================================================
   ROUTES
   ============================================================ */
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/auth', require('./routes/passwordRoutes'));
app.use('/api/employees', require('./routes/employeeRoutes'));
app.use('/api/masters', require('./routes/masterRoutes'));
app.use('/api/attendance', require('./routes/attendanceRoutes'));
app.use('/api/bonuses', require('./routes/bonusRoutes'));
app.use('/api/increments', require('./routes/incrementRoutes'));
app.use('/api/payroll', require('./routes/payrollRoutes'));
app.use('/api/salary', require('./routes/salaryRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));

/* ============================================================
   404 HANDLER
   ============================================================ */
app.use((req, res) => {
  console.log('❌ Route not found:', req.method, req.originalUrl);
  res.status(404).json({ message: 'Route not found' });
});

/* ============================================================
   ERROR HANDLER
   ============================================================ */
app.use((err, req, res, next) => {
  console.error('🔥 Server error:', err);
  res.status(500).json({ message: 'Internal server error' });
});

/* ============================================================
   START SERVER
   ============================================================ */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});