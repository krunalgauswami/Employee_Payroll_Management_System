import { NavLink } from 'react-router-dom';
import {
  IconDashboard,
  IconEmployees,
  IconAttendance,
  IconDepartment,
  IconDesignation,
  IconCalendarYear,
  IconPayrollMaster,
  IconProcess,
  IconBonus,
  IconIncrement,
  IconSalary,
  IconReport,
} from './icons';

const menuSections = [
  {
    title: null,
    items: [
      { label: 'Dashboard', icon: IconDashboard, path: '/admin/dashboard' },
    ],
  },
  {
    title: 'EMPLOYEE',
    items: [
      { label: 'Employee Master', icon: IconEmployees, path: '/admin/employees' },
      { label: 'Attendance', icon: IconAttendance, path: '/admin/attendance' },
    ],
  },
  {
    title: 'MASTERS',
    items: [
      { label: 'Department', icon: IconDepartment, path: '/admin/departments' },
      { label: 'Designation', icon: IconDesignation, path: '/admin/designations' },
      { label: 'Payroll Year', icon: IconCalendarYear, path: '/admin/payroll-years' },
    ],
  },
  {
    title: 'PAYROLL',
    items: [
      { label: 'Payroll Master', icon: IconPayrollMaster, path: '/admin/salary-structures' },
      { label: 'Process Payroll', icon: IconProcess, path: '/admin/process-payroll' },
      { label: 'Bonus', icon: IconBonus, path: '/admin/bonuses' },
      { label: 'Increment', icon: IconIncrement, path: '/admin/increments' },
      { label: 'Salary', icon: IconSalary, path: '/admin/salary' },
    ],
  },
  {
    title: 'REPORTS',
    items: [
      { label: 'Salary Report', icon: IconReport, path: '/admin/reports/salary' },
      { label: 'TDS Report', icon: IconReport, path: '/admin/reports/tds' },
      { label: 'Bonus Report', icon: IconReport, path: '/admin/reports/bonus' },
      { label: 'Increment Report', icon: IconReport, path: '/admin/reports/increment' },
      { label: 'Payroll Analysis', icon: IconReport, path: '/admin/reports/analysis' },
    ],
  },
];

export default function Sidebar({ collapsed, onClose }) {
  return (
    <aside className={`admin-sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="brand-logo">
          <svg viewBox="0 0 60 60" width="34" height="34">
            <defs>
              <linearGradient id="sbBlueG" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1e88e5" />
                <stop offset="100%" stopColor="#1565c0" />
              </linearGradient>
              <linearGradient id="sbGreenG" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#43a047" />
                <stop offset="100%" stopColor="#2e7d32" />
              </linearGradient>
            </defs>
            <circle cx="20" cy="16" r="8" fill="url(#sbBlueG)" />
            <circle cx="42" cy="16" r="8" fill="url(#sbBlueG)" />
            <path d="M22 30 Q30 24 38 30 L38 34 Q30 28 22 34 Z" fill="url(#sbGreenG)" />
            <path d="M8 52 C8 40 20 34 30 34 C40 34 52 40 52 52 L44 52 C44 44 38 40 30 40 C22 40 16 44 16 52 Z" fill="url(#sbGreenG)" />
          </svg>
        </div>
        {!collapsed && (
          <div className="brand-text">
            <h3>PayFlow <span>ERP</span></h3>
            <p>Payroll Management</p>
          </div>
        )}
      </div>

      {/* Menu */}
      <nav className="sidebar-nav">
        {menuSections.map((section, idx) => (
          <div key={idx} className="nav-section">
            {section.title && !collapsed && (
              <div className="nav-section-title">{section.title}</div>
            )}
            {section.title && collapsed && <div className="nav-section-divider"></div>}
            
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `nav-item ${isActive ? 'active' : ''}`
                  }
                  title={collapsed ? item.label : ''}
                >
                  <span className="nav-icon">
                    <Icon />
                  </span>
                  {!collapsed && <span className="nav-label">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}