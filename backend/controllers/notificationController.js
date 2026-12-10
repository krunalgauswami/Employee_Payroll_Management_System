// controllers/notificationController.js
const db = require('../config/db');

/* ============================================================
   GET ALL NOTIFICATIONS — મહત્વની વસ્તુઓ + Employee Add/Remove
   ============================================================ */
exports.list = async (req, res) => {
  try {
    const notifications = [];

    /* ============ 1. 👤 RECENT EMPLOYEES (last 3) ============ */
    /* ✅ Employee add/remove ની notification */
    const [employees] = await db.query(
      `SELECT employee_id, first_name, last_name, created_at, updated_at, status
       FROM employees
       ORDER BY created_at DESC
       LIMIT 3`
    );

    employees.forEach((e) => {
      const fullName = `${e.first_name} ${e.last_name || ''}`.trim();
      
      // ✅ જો employee terminated હોય → "Removed" notification
      if (e.status === 'terminated') {
        notifications.push({
          id: `emp-removed-${e.employee_id}`,
          type: 'error',
          title: 'Employee Removed',
          message: `${fullName} has been removed from the team`,
          time: formatTimeAgo(e.updated_at || e.created_at),
          created_at: e.updated_at || e.created_at,
          read: false,
          link: '/admin/employees',
        });
      } else {
        // ✅ નવો employee → "Added" notification
        notifications.push({
          id: `emp-${e.employee_id}`,
          type: 'info',
          title: 'New Employee Added',
          message: `${fullName} joined the team`,
          time: formatTimeAgo(e.created_at),
          created_at: e.created_at,
          read: false,
          link: '/admin/employees',
        });
      }
    });

    /* ============ 2. ⚠️ PENDING PAYROLL ============ */
    const [pendingPayroll] = await db.query(
      `SELECT COUNT(*) as count 
       FROM payroll 
       WHERE status IN ('draft', 'calculated')`
    );

    if (pendingPayroll[0].count > 0) {
      notifications.push({
        id: 'payroll-pending',
        type: 'warning',
        title: 'Payroll Pending',
        message: `${pendingPayroll[0].count} payroll records pending approval`,
        time: 'Just now',
        created_at: new Date(),
        read: false,
        link: '/admin/process-payroll',
      });
    }

    /* ============ 3. ✅ APPROVED PAYROLL ============ */
    const [approvedPayroll] = await db.query(
      `SELECT COUNT(*) as count 
       FROM payroll 
       WHERE status = 'approved'`
    );

    if (approvedPayroll[0].count > 0) {
      notifications.push({
        id: 'payroll-approved',
        type: 'success',
        title: 'Payroll Approved',
        message: `${approvedPayroll[0].count} payroll records approved and ready to pay`,
        time: 'Just now',
        created_at: new Date(),
        read: false,
        link: '/admin/process-payroll',
      });
    }

    /* ============ 4. 💰 RECENT BONUSES (last 2) ============ */
    const [bonuses] = await db.query(
      `SELECT b.bonus_id, b.bonus_amount, b.created_at, 
              e.first_name, e.last_name
       FROM bonuses b
       JOIN employees e ON e.employee_id = b.employee_id
       WHERE b.status IN ('approved', 'paid')
       ORDER BY b.created_at DESC
       LIMIT 2`
    );

    bonuses.forEach((b) => {
      notifications.push({
        id: `bonus-${b.bonus_id}`,
        type: 'success',
        title: 'Bonus Approved',
        message: `₹${Number(b.bonus_amount).toLocaleString('en-IN')} bonus for ${b.first_name} ${b.last_name || ''}`,
        time: formatTimeAgo(b.created_at),
        created_at: b.created_at,
        read: false,
        link: '/admin/bonuses',
      });
    });

    /* ============ 5. 📈 RECENT INCREMENTS (last 2) ============ */
    const [increments] = await db.query(
      `SELECT i.increment_id, i.increment_amount, i.created_at,
              e.first_name, e.last_name
       FROM increments i
       JOIN employees e ON e.employee_id = i.employee_id
       ORDER BY i.created_at DESC
       LIMIT 2`
    );

    increments.forEach((i) => {
      notifications.push({
        id: `inc-${i.increment_id}`,
        type: 'info',
        title: 'Increment Added',
        message: `${i.first_name} ${i.last_name || ''} — ₹${Number(i.increment_amount).toLocaleString('en-IN')} increment`,
        time: formatTimeAgo(i.created_at),
        created_at: i.created_at,
        read: false,
        link: '/admin/increments',
      });
    });

    /* ============ SORT BY DATE ============ */
    notifications.sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );

    res.json({ data: notifications });
  } catch (err) {
    console.error('❌ Notifications error:', err);
    res.status(500).json({ message: err.message });
  }
};

/* ============================================================
   MARK ONE AS READ
   ============================================================ */
exports.markRead = async (req, res) => {
  res.json({ message: 'Marked as read', id: req.params.id });
};

/* ============================================================
   MARK ALL AS READ
   ============================================================ */
exports.markAllRead = async (req, res) => {
  res.json({ message: 'All marked as read' });
};

/* ============================================================
   TIME AGO HELPER
   ============================================================ */
function formatTimeAgo(date) {
  if (!date) return 'Just now';
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);

  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
  return new Date(date).toLocaleDateString('en-IN');
}