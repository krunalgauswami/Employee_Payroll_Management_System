import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import {
  IconArrowUp,
  IconArrowDown,
  IconEmployees,
  IconSalary,
  IconProcess,
  IconBonus,
} from '../../components/icons';
import '../../styles/admin-dashboard.css';

const fmtINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function Dashboard() {
  const { user } = useAuth();

  const [stats, setStats] = useState([]);
  const [recentPayrolls, setRecentPayrolls] = useState([]);
  const [departmentData, setDepartmentData] = useState([]);
  const [loading, setLoading] = useState(true);

  /* ============================================================
     API થી ડેટા લાવો
     ============================================================ */
  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [statsRes, payrollsRes, deptsRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/recent-payrolls'),
          api.get('/dashboard/departments'),
        ]);

        const s = statsRes.data.data || {};
        const p = payrollsRes.data.data || [];
        const d = deptsRes.data.data || [];

        /* ============ 4 KPI CARDS ============ */
        setStats([
          {
            label: 'Total Employees',
            value: String(s.total_employees || 0),
            change: `+${s.new_employees || 0}`,
            changeType: 'up',
            icon: IconEmployees,
            color: 'blue',
          },
          {
            label: 'Monthly Payroll',
            value: fmtINR(s.monthly_payroll || 0),
            change: `${s.payroll_change >= 0 ? '+' : ''}${s.payroll_change || 0}%`,
            changeType: (s.payroll_change || 0) >= 0 ? 'up' : 'down',
            icon: IconSalary,
            color: 'green',
          },
          {
            // ✅ Pending → Approved
            label: 'Approved Payroll',
            value: String(s.approved_payroll || 0),
            change: `+${s.approved_change || 0}`,
            changeType: 'up',
            icon: IconProcess,
            color: 'orange',
          },
          {
            label: 'Total Bonus (YTD)',
            value: fmtINR(s.total_bonus_ytd || 0),
            change: `+${s.bonus_change || 0}%`,
            changeType: 'up',
            icon: IconBonus,
            color: 'purple',
          },
        ]);

        /* ============ RECENT PAYROLLS ============ */
        setRecentPayrolls(
          p.map((r) => ({
            id: r.payroll_id,
            employee: `${r.first_name || ''} ${r.last_name || ''}`.trim(),
            code: r.employee_code,
            month: r.payroll_month
              ? new Date(r.payroll_month).toLocaleDateString('en-IN', {
                  month: 'short',
                  year: 'numeric',
                })
              : '—',
            amount: fmtINR(r.net_salary || 0),
            status: r.status || 'pending',
          }))
        );

        /* ============ DEPARTMENTS ============ */
        const totalEmp = d.reduce(
          (sum, x) => sum + Number(x.employee_count || 0),
          0
        );

        const deptColors = [
          '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6',
          '#ec4899', '#14b8a6', '#6366f1', '#ef4444',
        ];

        setDepartmentData(
          d.map((dept, i) => ({
            name: dept.department_name,
            count: Number(dept.employee_count || 0),
            color: deptColors[i % deptColors.length],
            percent:
              totalEmp > 0
                ? Math.round((Number(dept.employee_count || 0) / totalEmp) * 100)
                : 0,
          }))
        );
      } catch (err) {
        console.error('Dashboard load error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="admin-dashboard">
      {/* ============ WELCOME BANNER ============ */}
      <div className="welcome-banner">
        <div className="welcome-text">
          <h1>
            {getGreeting()}, {user?.name || 'Admin'} 👋
          </h1>
          <p>Here's what's happening with your payroll today.</p>
        </div>
        <div className="welcome-date">
          {new Date().toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </div>
      </div>

      {/* ============ 4 KPI CARDS ============ */}
      {!loading && stats.length > 0 && (
        <div className="kpi-grid">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div key={idx} className={`kpi-card kpi-${stat.color}`}>
                <div className="kpi-header">
                  <div className={`kpi-icon kpi-icon-${stat.color}`}>
                    <Icon />
                  </div>
                  <div className={`kpi-change ${stat.changeType}`}>
                    {stat.changeType === 'up' ? <IconArrowUp /> : <IconArrowDown />}
                    {stat.change}
                  </div>
                </div>
                <div className="kpi-value">{stat.value}</div>
                <div className="kpi-label">{stat.label}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* ============ TWO COLUMN LAYOUT ============ */}
      <div className="dashboard-grid">
        {/* Recent Payrolls */}
        <div className="dashboard-card">
          <div className="card-header">
            <h3>Recent Payrolls</h3>
            <a href="/admin/process-payroll" className="card-link">
              View all →
            </a>
          </div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Code</th>
                  <th>Month</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentPayrolls.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: 20 }}>
                      No recent payrolls
                    </td>
                  </tr>
                ) : (
                  recentPayrolls.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="employee-cell">
                          <div className="emp-avatar">
                            {p.employee
                              .split(' ')
                              .map((n) => n[0])
                              .join('')}
                          </div>
                          <span>{p.employee}</span>
                        </div>
                      </td>
                      <td>
                        <code>{p.code}</code>
                      </td>
                      <td>{p.month}</td>
                      <td className="amount">{p.amount}</td>
                      <td>
                        <span className={`status-badge status-${p.status}`}>
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Department Distribution */}
        <div className="dashboard-card">
          <div className="card-header">
            <h3>Departments</h3>
            <a href="/admin/departments" className="card-link">
              Manage →
            </a>
          </div>
          <div className="dept-list">
            {departmentData.length === 0 ? (
              <div className="empty-state">
                <h3>No departments</h3>
              </div>
            ) : (
              departmentData.map((dept) => (
                <div key={dept.name} className="dept-item">
                  <div className="dept-top">
                    <div className="dept-name">
                      <span
                        className="dept-dot"
                        style={{ background: dept.color }}
                      ></span>
                      {dept.name}
                    </div>
                    <div className="dept-count">{dept.count} emp</div>
                  </div>
                  <div className="dept-bar">
                    <div
                      className="dept-bar-fill"
                      style={{
                        width: `${dept.percent}%`,
                        background: dept.color,
                      }}
                    ></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ============ QUICK ACTIONS ============ */}
      <div className="dashboard-card">
        <div className="card-header">
          <h3>Quick Actions</h3>
        </div>
        <div className="quick-actions">
          <a href="/admin/employees" className="quick-action">
            <div className="qa-icon blue">
              <IconEmployees />
            </div>
            <div className="qa-text">
              <div className="qa-title">Add Employee</div>
              <div className="qa-desc">Register new employee</div>
            </div>
          </a>
          <a href="/admin/process-payroll" className="quick-action">
            <div className="qa-icon green">
              <IconProcess />
            </div>
            <div className="qa-text">
              <div className="qa-title">Process Payroll</div>
              <div className="qa-desc">Run monthly payroll</div>
            </div>
          </a>
          <a href="/admin/bonuses" className="quick-action">
            <div className="qa-icon orange">
              <IconBonus />
            </div>
            <div className="qa-text">
              <div className="qa-title">Add Bonus</div>
              <div className="qa-desc">Give bonus to employee</div>
            </div>
          </a>
          <a href="/admin/salary" className="quick-action">
            <div className="qa-icon purple">
              <IconSalary />
            </div>
            <div className="qa-text">
              <div className="qa-title">View Salary</div>
              <div className="qa-desc">Check salary details</div>
            </div>
          </a>
        </div>
      </div>
    </div>
  );
}