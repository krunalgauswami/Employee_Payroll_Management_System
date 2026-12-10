import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import AdminLayout from './components/AdminLayout';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AdminDashboard from './pages/admin/Dashboard';
import Employees from './pages/admin/Employees';
import Attendance from './pages/admin/Attendance';
import Departments from './pages/admin/Departments';
import Designations from './pages/admin/Designations';
import PayrollYears from './pages/admin/PayrollYears';
import Bonuses from './pages/admin/Bonuses';
import Increments from './pages/admin/Increments';
import PayrollMaster from './pages/admin/PayrollMaster';
import ProcessPayroll from './pages/admin/ProcessPayroll';
import Salary from './pages/admin/Salary';
import Reports from './pages/admin/Reports';
import Profile from './pages/admin/Profile';
import Register from './pages/Register';
import Notifications from './pages/admin/Notifications';

/* ============================================================
   EMPLOYEE DASHBOARD
   ============================================================ */
function EmployeeDashboard() {
  const { user, logout } = useAuth();
  return (
    <div style={{ padding: 40, fontFamily: 'sans-serif' }}>
      <h1>👤 Employee Dashboard</h1>
      <p>Welcome, {user?.name}!</p>
      <button
        onClick={logout}
        style={{
          marginTop: 20,
          padding: '10px 20px',
          cursor: 'pointer',
          borderRadius: 8,
          border: '1px solid #ccc',
          background: '#fff',
        }}
      >
        Logout
      </button>
    </div>
  );
}

/* ============================================================
   ROOT REDIRECT — Role-based
   ============================================================ */
function RootRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return user.role === 'employee' ? (
    <Navigate to="/employee/dashboard" replace />
  ) : (
    <Navigate to="/admin/dashboard" replace />
  );
}

/* ============================================================
   MAIN APP
   ============================================================ */
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* ============ PUBLIC ROUTES ============ */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          {/* ============ ROOT ============ */}
          <Route path="/" element={<RootRedirect />} />

          {/* ============ ADMIN ROUTES ============ */}
          <Route
            path="/admin"
            element={
              <PrivateRoute roles={['admin', 'hr']}>
                <AdminLayout />
              </PrivateRoute>
            }
          >
            {/* Default redirect */}
            <Route index element={<Navigate to="/admin/dashboard" replace />} />

            {/* Dashboard */}
            <Route path="dashboard" element={<AdminDashboard />} />

            {/* Profile */}
            <Route path="profile" element={<Profile />} />
            <Route path="notifications" element={<Notifications />} />
            
            {/* Employee */}
            <Route path="employees" element={<Employees />} />
            <Route path="attendance" element={<Attendance />} />

            {/* Masters */}
            <Route path="departments" element={<Departments />} />
            <Route path="designations" element={<Designations />} />
            <Route path="payroll-years" element={<PayrollYears />} />

            {/* Payroll */}
            <Route path="salary-structures" element={<PayrollMaster />} />
            <Route path="process-payroll" element={<ProcessPayroll />} />
            <Route path="bonuses" element={<Bonuses />} />
            <Route path="increments" element={<Increments />} />
            <Route path="salary" element={<Salary />} />

            {/* Reports */}
            <Route path="reports/:type" element={<Reports />} />
          </Route>

          {/* ============ EMPLOYEE ROUTES ============ */}
          <Route
            path="/employee/dashboard"
            element={
              <PrivateRoute roles={['employee']}>
                <EmployeeDashboard />
              </PrivateRoute>
            }
          />

          {/* ============ FALLBACK ============ */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}