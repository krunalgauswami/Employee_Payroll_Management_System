import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import * as XLSX from 'xlsx';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import DownloadButton from '../../components/DownloadButton';
import { exportToExcel, exportToPDF } from '../../Utility/exportUtils';
import { IconReport } from '../../components/icons';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import '../../styles/admin-crud.css';

const REPORT_TITLES = {
  salary: 'Salary Report',
  tds: 'TDS Report',
  bonus: 'Bonus Report',
  increment: 'Increment Report',
  analysis: 'Payroll Analysis',
};

const COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6',
  '#ef4444', '#14b8a6', '#ec4899', '#6366f1',
];

/* ✅ fmtINR — Decimal દૂર કર્યો */
const fmtINR = (n) => {
  const num = Number(n || 0);
  const rounded = Math.round(num);
  return `₹${rounded.toLocaleString('en-IN')}`;
};

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

/* ✅ Allowances = Gross - Basic */
const calcAllowances = (r) => {
  const gross = Number(r.gross_salary || 0);
  const basic = Number(r.basic_salary || 0);
  return Math.max(0, gross - basic);
};

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  return (
    <div style={{
      background: '#fff',
      border: '1px solid #e2e8f0',
      borderRadius: 10,
      padding: '12px 16px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
      fontSize: '0.85rem',
    }}>
      <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>
        {data.department_name || data.name}
      </div>
      {data.employee_count !== undefined && (
        <div style={{ color: '#64748b' }}>
          Employees: <strong style={{ color: '#0f172a' }}>{data.employee_count}</strong>
        </div>
      )}
      {data.total_salary !== undefined && (
        <div style={{ color: '#64748b' }}>
          Total: <strong style={{ color: '#059669' }}>{fmtINR(data.total_salary)}</strong>
        </div>
      )}
      {data.value !== undefined && (
        <div style={{ color: '#64748b' }}>
          Amount: <strong style={{ color: '#059669' }}>{fmtINR(data.value)}</strong>
        </div>
      )}
    </div>
  );
};

/* ============ DONUT CHART ============ */
function DonutChart({ data, colors, total, size = 240 }) {
  const strokeWidth = 32;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  let cumulativePercent = 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      style={{
        display: 'block',
        margin: '0 auto',
        filter: 'drop-shadow(0 8px 20px rgba(0,0,0,0.08))',
      }}
    >
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke="#f1f5f9"
        strokeWidth={strokeWidth}
      />
      {data.map((item, i) => {
        const value = Number(item.total_salary || item.value || 0);
        const percent = total > 0 ? value / total : 0;
        const dashArray = `${percent * circumference} ${circumference}`;
        const dashOffset = -cumulativePercent * circumference;
        const color = colors[i % colors.length];
        cumulativePercent += percent;

        return (
          <circle
            key={i}
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={dashArray}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${center} ${center})`}
            strokeLinecap="butt"
          />
        );
      })}
      <text
        x={center}
        y={center - 6}
        textAnchor="middle"
        fontSize="10"
        fontWeight="700"
        fill="#94a3b8"
        letterSpacing="1.5"
      >
        TOTAL
      </text>
      <text
        x={center}
        y={center + 18}
        textAnchor="middle"
        fontSize="18"
        fontWeight="800"
        fill="#0f172a"
        letterSpacing="-0.5"
      >
        ₹{(total / 100000).toFixed(2)}L
      </text>
    </svg>
  );
}

/* ============ GRAPHIC VIEW ============ */
function GraphicView({ type, data, analysisData }) {
  const chartData = (analysisData.byDept || []).filter(
    (d) => Number(d.total_salary) > 0
  );
  const totalSalary = chartData.reduce(
    (sum, d) => sum + Number(d.total_salary || 0),
    0
  );

  if (type === 'analysis') {
    return (
      <>
        <div className="dashboard-card" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <h3>📊 Monthly Payroll Trend</h3>
          </div>
          {analysisData.monthly.length === 0 ? (
            <div className="empty-state"><h3>No data</h3></div>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={analysisData.monthly}
                margin={{ top: 20, right: 30, left: 20, bottom: 30 }}
              >
                <defs>
                  <linearGradient id="monthlyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={1} />
                    <stop offset="100%" stopColor="#1e40af" stopOpacity={0.6} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month_label" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  tickFormatter={(v) =>
                    v >= 100000
                      ? `₹${(v / 100000).toFixed(1)}L`
                      : `₹${(v / 1000).toFixed(0)}K`
                  }
                />
                <Tooltip />
                <Bar dataKey="net" fill="url(#monthlyGrad)" radius={[8, 8, 0, 0]} maxBarSize={80} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="charts-grid" id="analysis-charts">
          <div className="chart-box">
            <h4 className="chart-title">Department Distribution</h4>
            <div className="pie-wrapper">
              <DonutChart data={chartData} colors={COLORS} total={totalSalary} size={240} />
            </div>
            <div className="pie-legend">
              {chartData.map((entry, index) => {
                const pct =
                  totalSalary > 0
                    ? ((Number(entry.total_salary) / totalSalary) * 100).toFixed(1)
                    : 0;
                return (
                  <div key={entry.department_name} className="pie-legend-item">
                    <span
                      className="pie-legend-dot"
                      style={{ background: COLORS[index % COLORS.length] }}
                    ></span>
                    <span className="pie-legend-name">{entry.department_name}</span>
                    <span className="pie-legend-pct">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="chart-box">
            <h4 className="chart-title">Salary Comparison</h4>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={chartData} margin={{ top: 20, right: 20, left: 10, bottom: 60 }}>
                <defs>
                  {chartData.map((entry, index) => (
                    <linearGradient
                      key={`grad-${index}`}
                      id={`barGrad-${index}`}
                      x1="0" y1="0" x2="0" y2="1"
                    >
                      <stop offset="0%" stopColor={COLORS[index % COLORS.length]} stopOpacity={1} />
                      <stop offset="100%" stopColor={COLORS[index % COLORS.length]} stopOpacity={0.6} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="department_name"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  angle={-25}
                  textAnchor="end"
                  height={60}
                  interval={0}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  tickFormatter={(v) =>
                    v >= 100000
                      ? `₹${(v / 100000).toFixed(1)}L`
                      : `₹${(v / 1000).toFixed(0)}K`
                  }
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="total_salary" radius={[8, 8, 0, 0]} maxBarSize={70}>
                  {chartData.map((entry, index) => (
                    <Cell key={`bar-${index}`} fill={`url(#barGrad-${index})`} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </>
    );
  }

  // Simple chart for other reports
  const simpleChartData = data.slice(0, 15).map((r) => ({
    name: `${r.first_name || ''} ${r.last_name || ''}`.trim() || r.employee_code,
    value: Number(
      r.net_salary ||
        r.deduction_amount ||
        r.bonus_amount ||
        r.increment_amount ||
        0
    ),
    detail: r.deduction_type || r.earning_type || r.bonus_type || r.reason || '—',
  }));

  return (
    <div className="dashboard-card">
      <div className="card-header">
        <h3>📊 {REPORT_TITLES[type]} — Visual Chart</h3>
      </div>
      {simpleChartData.length === 0 ? (
        <div className="empty-state"><h3>No data</h3></div>
      ) : (
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={simpleChartData} margin={{ top: 20, right: 30, left: 20, bottom: 80 }}>
            <defs>
              {simpleChartData.map((_, index) => (
                <linearGradient
                  key={`sg-${index}`}
                  id={`simpleGrad-${index}`}
                  x1="0" y1="0" x2="0" y2="1"
                >
                  <stop offset="0%" stopColor={COLORS[index % COLORS.length]} stopOpacity={1} />
                  <stop offset="100%" stopColor={COLORS[index % COLORS.length]} stopOpacity={0.5} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: '#64748b' }}
              angle={-30}
              textAnchor="end"
              height={80}
              interval={0}
            />
            <YAxis
              tick={{ fontSize: 12, fill: '#64748b' }}
              tickFormatter={(v) =>
                v >= 100000
                  ? `₹${(v / 100000).toFixed(1)}L`
                  : `₹${(v / 1000).toFixed(0)}K`
              }
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={60}>
              {simpleChartData.map((entry, index) => (
                <Cell key={`sbar-${index}`} fill={`url(#simpleGrad-${index})`} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

/* ============ PAGINATION COMPONENT ============ */
function PaginationBar({ page, totalPages, total, onPrev, onNext }) {
  if (total === 0) return null;
  return (
    <div className="pagination">
      <div className="pagination-info">
        Page {page} of {totalPages} • Total: {total}
      </div>
      <div className="pagination-controls">
        <button onClick={onPrev} disabled={page === 1}>
          ← Prev
        </button>
        <span className="page-current">{page}</span>
        <button onClick={onNext} disabled={page === totalPages}>
          Next →
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   SUMMARY MODAL — SMALLER FONT + NO DECIMAL POINT
   ============================================================ */
function SummaryModal({ data, onClose }) {
  if (!data || data.length === 0) return null;

  /* ============ 1. GRAND TOTALS ============ */
  const totals = data.reduce(
    (acc, r) => {
      acc.basic += Number(r.basic_salary || 0);
      acc.allowances += calcAllowances(r);
      acc.gross += Number(r.gross_salary || 0);
      acc.deductions += Number(r.total_deductions || 0);
      acc.net += Number(r.net_salary || 0);
      return acc;
    },
    { basic: 0, allowances: 0, gross: 0, deductions: 0, net: 0 }
  );

  // ✅ Decimal point દૂર કરવા Math.round()
  const avgNet = data.length > 0 ? Math.round(totals.net / data.length) : 0;
  const avgGross = data.length > 0 ? Math.round(totals.gross / data.length) : 0;

  /* ============ 2. EMPLOYEE-WISE SUMMARY ============ */
  const employeeMap = {};

  data.forEach((r) => {
    const key = r.employee_id || r.employee_code || r.email;
    if (!key) return;

    if (!employeeMap[key]) {
      employeeMap[key] = {
        employee_id: key,
        employee_code: r.employee_code,
        first_name: r.first_name,
        last_name: r.last_name,
        photo: r.photo,
        department_name: r.department_name,
        months: 0,
        basic: 0,
        allowances: 0,
        gross: 0,
        deductions: 0,
        net: 0,
      };
    }

    const emp = employeeMap[key];
    emp.months += 1;
    emp.basic += Number(r.basic_salary || 0);
    emp.allowances += calcAllowances(r);
    emp.gross += Number(r.gross_salary || 0);
    emp.deductions += Number(r.total_deductions || 0);
    emp.net += Number(r.net_salary || 0);
  });

  const employeeSummary = Object.values(employeeMap).sort(
    (a, b) => b.net - a.net
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content modal-large summary-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 1100 }}
      >
        <div className="modal-header">
          <h2>📊 Salary Summary</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {/* ============ TOP CARDS ============ */}
          <div className="attendance-stats">
            <div className="att-stat-card stat-blue">
              <div className="att-stat-label">👥 Total Employees</div>
              <div className="att-stat-value">{employeeSummary.length}</div>
            </div>
            <div className="att-stat-card stat-purple">
              <div className="att-stat-label">💼 Total Basic</div>
              <div className="att-stat-value">{fmtINR(totals.basic)}</div>
            </div>
            <div className="att-stat-card stat-teal">
              <div className="att-stat-label">💰 Total Allowances</div>
              <div className="att-stat-value">{fmtINR(totals.allowances)}</div>
            </div>
            <div className="att-stat-card stat-green">
              <div className="att-stat-label">📈 Total Gross</div>
              <div className="att-stat-value">{fmtINR(totals.gross)}</div>
            </div>
            <div className="att-stat-card stat-red">
              <div className="att-stat-label">📉 Total Deductions</div>
              <div className="att-stat-value">{fmtINR(totals.deductions)}</div>
            </div>
            <div className="att-stat-card stat-emerald">
              <div className="att-stat-label">✅ Total Net Paid</div>
              <div className="att-stat-value">{fmtINR(totals.net)}</div>
            </div>
            <div className="att-stat-card stat-orange">
              <div className="att-stat-label">📊 Avg Gross</div>
              <div className="att-stat-value">{fmtINR(avgGross)}</div>
            </div>
            <div className="att-stat-card stat-indigo">
              <div className="att-stat-label">🎯 Avg Net</div>
              <div className="att-stat-value">{fmtINR(avgNet)}</div>
            </div>
          </div>

          {/* ============ OVERALL BREAKDOWN ============ */}
          <div className="dashboard-card" style={{ marginTop: 20 }}>
            <div className="card-header">
              <h3>📋 Overall Breakdown</h3>
            </div>
            <div className="salary-summary">
              <div className="salary-row">
                <span>Basic Salary</span>
                <span>{fmtINR(totals.basic)}</span>
              </div>
              <div className="salary-row">
                <span>+ Allowances (HRA + Transport + Medical + Other)</span>
                <span style={{ color: '#1e6ce0' }}>{fmtINR(totals.allowances)}</span>
              </div>
              <div className="salary-row salary-divider">
                <span><strong>= Gross Salary</strong></span>
                <span><strong style={{ color: '#059669' }}>{fmtINR(totals.gross)}</strong></span>
              </div>
              <div className="salary-row deduction">
                <span>− Total Deductions (PF + Tax + PT)</span>
                <span>{fmtINR(totals.deductions)}</span>
              </div>
              <div className="salary-row salary-total">
                <span><strong>Net Salary</strong></span>
                <span><strong>{fmtINR(totals.net)}</strong></span>
              </div>
            </div>
          </div>

          {/* ============ EMPLOYEE-WISE SUMMARY ============ */}
          <div className="dashboard-card" style={{ marginTop: 20 }}>
            <div className="card-header">
              <h3>👤 Employee-wise Total </h3>
            </div>

            {employeeSummary.length === 0 ? (
              <div className="empty-state"><h3>No employee data</h3></div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Department</th>
                      <th>Months</th>
                      <th>Basic</th>
                      <th>Allowances</th>
                      <th>Gross</th>
                      <th>Deductions</th>
                      <th>Net Paid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employeeSummary.map((emp) => (
                      <tr key={emp.employee_id}>
                        <td>
                          <div className="employee-cell">
                            <div className="emp-avatar">
                              {emp.photo ? (
                                <img
                                  src={emp.photo}
                                  alt={emp.first_name}
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                    e.target.parentNode.textContent = `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`;
                                  }}
                                />
                              ) : (
                                `${emp.first_name?.[0] || ''}${emp.last_name?.[0] || ''}`
                              )}
                            </div>
                            <div>
                              <div className="emp-name">
                                {emp.first_name} {emp.last_name}
                              </div>
                              <div className="emp-email">{emp.employee_code}</div>
                            </div>
                          </div>
                        </td>
                        <td>{emp.department_name || '—'}</td>
                        <td><strong>{emp.months}</strong></td>
                        <td>{fmtINR(emp.basic)}</td>
                        <td style={{ color: '#1e6ce0' }}>{fmtINR(emp.allowances)}</td>
                        <td><strong>{fmtINR(emp.gross)}</strong></td>
                        <td style={{ color: '#dc2626' }}>{fmtINR(emp.deductions)}</td>
                        <td>
                          <strong style={{ color: '#059669', fontSize: '0.9rem' }}>
                            {fmtINR(emp.net)}
                          </strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                      <td colSpan="2" style={{ textAlign: 'right', paddingRight: 20 }}>
                        TOTAL:
                      </td>
                      <td>{data.length}</td>
                      <td>{fmtINR(totals.basic)}</td>
                      <td style={{ color: '#1e6ce0' }}>{fmtINR(totals.allowances)}</td>
                      <td>{fmtINR(totals.gross)}</td>
                      <td style={{ color: '#dc2626' }}>{fmtINR(totals.deductions)}</td>
                      <td style={{ color: '#059669' }}>{fmtINR(totals.net)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============ TABLE VIEW ============ */
function TableView({ type, data, analysisData, title }) {
  const [page, setPage] = useState(1);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const itemsPerPage = 10;

  useEffect(() => { setPage(1); }, [data, type]);

  const paginate = (arr) => {
    const totalPages = Math.ceil(arr.length / itemsPerPage) || 1;
    const indexOfLast = page * itemsPerPage;
    const indexOfFirst = indexOfLast - itemsPerPage;
    return {
      currentItems: arr.slice(indexOfFirst, indexOfLast),
      totalPages,
      total: arr.length,
    };
  };

  if (type === 'analysis') {
    const monthly = analysisData.monthly || [];
    const byDept = analysisData.byDept || [];

    const monthlyP = paginate(monthly);
    const deptP = paginate(byDept);

    return (
      <>
        <div className="dashboard-card">
          <div className="card-header">
            <h3>📊 Monthly Payroll Analysis</h3>
          </div>
          {monthly.length === 0 ? (
            <div className="empty-state"><h3>No data</h3></div>
          ) : (
            <>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Records</th>
                      <th>Gross</th>
                      <th>Net Paid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyP.currentItems.map((m) => (
                      <tr key={m.month_label}>
                        <td><strong>{m.month_label}</strong></td>
                        <td>{m.total_records}</td>
                        <td>{fmtINR(m.gross)}</td>
                        <td><strong style={{ color: '#059669' }}>{fmtINR(m.net)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={page}
                totalPages={monthlyP.totalPages}
                total={monthlyP.total}
                onPrev={() => setPage((p) => Math.max(1, p - 1))}
                onNext={() => setPage((p) => Math.min(monthlyP.totalPages, p + 1))}
              />
            </>
          )}
        </div>

        <div className="dashboard-card" style={{ marginTop: 20 }}>
          <div className="card-header">
            <h3>🏢 Department-wise Payroll</h3>
          </div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Employees</th>
                  <th>Total Salary</th>
                </tr>
              </thead>
              <tbody>
                {deptP.currentItems.map((d) => (
                  <tr key={d.department_name}>
                    <td><strong>{d.department_name}</strong></td>
                    <td>{d.employee_count}</td>
                    <td><strong style={{ color: '#059669' }}>{fmtINR(d.total_salary)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar
            page={page}
            totalPages={deptP.totalPages}
            total={deptP.total}
            onPrev={() => setPage((p) => Math.max(1, p - 1))}
            onNext={() => setPage((p) => Math.min(deptP.totalPages, p + 1))}
          />
        </div>
      </>
    );
  }

  /* ============ SALARY REPORT ============ */
  if (type === 'salary') {
    const p = paginate(data);
    return (
      <>
        <div className="dashboard-card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h3>📄 {title} ({data.length})</h3>
            {data.length > 0 && (
              <button
                className="btn-primary"
                onClick={() => setSummaryOpen(true)}
                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
              >
                📊 Summary
              </button>
            )}
          </div>
          {data.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><IconReport /></div>
              <h3>No records found</h3>
            </div>
          ) : (
            <>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Code</th>
                      <th>Department</th>
                      <th>Date</th>
                      <th>Basic</th>
                      <th>Allowances</th>
                      <th>Gross</th>
                      <th>Deductions</th>
                      <th>Net</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.currentItems.map((r, i) => (
                      <tr key={i}>
                        <td>
                          <div className="employee-cell">
                            <div className="emp-avatar">
                              {r.photo ? (
                                <img
                                  src={r.photo}
                                  alt={r.first_name}
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                    e.target.parentNode.textContent = `${r.first_name?.[0] || ''}${r.last_name?.[0] || ''}`;
                                  }}
                                />
                              ) : (
                                `${r.first_name?.[0] || ''}${r.last_name?.[0] || ''}`
                              )}
                            </div>
                            <div>
                              <div className="emp-name">{r.first_name} {r.last_name}</div>
                              <div className="emp-email">{r.employee_code}</div>
                            </div>
                          </div>
                        </td>
                        <td><code>{r.employee_code}</code></td>
                        <td>{r.department_name || '—'}</td>
                        <td>{fmtDate(r.payroll_month)}</td>
                        <td>{fmtINR(r.basic_salary)}</td>
                        <td style={{ color: '#1e6ce0' }}>{fmtINR(calcAllowances(r))}</td>
                        <td><strong>{fmtINR(r.gross_salary)}</strong></td>
                        <td style={{ color: '#dc2626' }}>{fmtINR(r.total_deductions)}</td>
                        <td><strong style={{ color: '#059669' }}>{fmtINR(r.net_salary)}</strong></td>
                        <td>
                          <span className={`status-badge status-${r.status === 'paid' ? 'paid' : 'pending'}`}>
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={page}
                totalPages={p.totalPages}
                total={p.total}
                onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
                onNext={() => setPage((prev) => Math.min(p.totalPages, prev + 1))}
              />
            </>
          )}
        </div>

        {summaryOpen && (
          <SummaryModal data={data} onClose={() => setSummaryOpen(false)} />
        )}
      </>
    );
  }

  /* ============ TDS REPORT ============ */
  if (type === 'tds') {
    const p = paginate(data);
    return (
      <div className="dashboard-card">
        <div className="card-header">
          <h3>📄 {title} ({data.length})</h3>
        </div>
        {data.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconReport /></div>
            <h3>No records found</h3>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Code</th>
                    <th>Department</th>
                    <th>Date</th>
                    <th>Type</th>
                    <th>TDS Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {p.currentItems.map((r, i) => (
                    <tr key={i}>
                      <td>
                        <div className="employee-cell">
                          <div className="emp-avatar">
                            {r.photo ? (
                              <img
                                src={r.photo}
                                alt={r.first_name}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.parentNode.textContent = `${r.first_name?.[0] || ''}${r.last_name?.[0] || ''}`;
                                }}
                              />
                            ) : (
                              `${r.first_name?.[0] || ''}${r.last_name?.[0] || ''}`
                            )}
                          </div>
                          <div>
                            <div className="emp-name">{r.first_name} {r.last_name}</div>
                            <div className="emp-email">{r.employee_code}</div>
                          </div>
                        </div>
                      </td>
                      <td><code>{r.employee_code}</code></td>
                      <td>{r.department_name || '—'}</td>
                      <td>{fmtDate(r.payroll_month)}</td>
                      <td>{r.deduction_type}</td>
                      <td><strong style={{ color: '#dc2626' }}>{fmtINR(r.deduction_amount)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={page}
              totalPages={p.totalPages}
              total={p.total}
              onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
              onNext={() => setPage((prev) => Math.min(p.totalPages, prev + 1))}
            />
          </>
        )}
      </div>
    );
  }

  /* ============ BONUS REPORT ============ */
  if (type === 'bonus') {
    const p = paginate(data);
    return (
      <div className="dashboard-card">
        <div className="card-header">
          <h3>📄 {title} ({data.length})</h3>
        </div>
        {data.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconReport /></div>
            <h3>No records found</h3>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Code</th>
                    <th>Department</th>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {p.currentItems.map((r, i) => (
                    <tr key={i}>
                      <td>
                        <div className="employee-cell">
                          <div className="emp-avatar">
                            {r.photo ? (
                              <img
                                src={r.photo}
                                alt={r.first_name}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.parentNode.textContent = `${r.first_name?.[0] || ''}${r.last_name?.[0] || ''}`;
                                }}
                              />
                            ) : (
                              `${r.first_name?.[0] || ''}${r.last_name?.[0] || ''}`
                            )}
                          </div>
                          <div>
                            <div className="emp-name">{r.first_name} {r.last_name}</div>
                            <div className="emp-email">{r.employee_code}</div>
                          </div>
                        </div>
                      </td>
                      <td><code>{r.employee_code}</code></td>
                      <td>{r.department_name || '—'}</td>
                      <td>{fmtDate(r.bonus_month)}</td>
                      <td>{r.bonus_type}</td>
                      <td><strong style={{ color: '#059669' }}>{fmtINR(r.bonus_amount)}</strong></td>
                      <td>
                        <span className={`status-badge status-${r.status === 'paid' || r.status === 'approved' ? 'paid' : 'pending'}`}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={page}
              totalPages={p.totalPages}
              total={p.total}
              onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
              onNext={() => setPage((prev) => Math.min(p.totalPages, prev + 1))}
            />
          </>
        )}
      </div>
    );
  }

  /* ============ INCREMENT REPORT ============ */
  if (type === 'increment') {
    const p = paginate(data);
    return (
      <div className="dashboard-card">
        <div className="card-header">
          <h3>📄 {title} ({data.length})</h3>
        </div>
        {data.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconReport /></div>
            <h3>No records found</h3>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Code</th>
                    <th>Department</th>
                    <th>Date</th>
                    <th>Old Salary</th>
                    <th>Increment</th>
                    <th>New Salary</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {p.currentItems.map((r, i) => (
                    <tr key={i}>
                      <td>
                        <div className="employee-cell">
                          <div className="emp-avatar">
                            {r.photo ? (
                              <img
                                src={r.photo}
                                alt={r.first_name}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.parentNode.textContent = `${r.first_name?.[0] || ''}${r.last_name?.[0] || ''}`;
                                }}
                              />
                            ) : (
                              `${r.first_name?.[0] || ''}${r.last_name?.[0] || ''}`
                            )}
                          </div>
                          <div>
                            <div className="emp-name">{r.first_name} {r.last_name}</div>
                            <div className="emp-email">{r.employee_code}</div>
                          </div>
                        </div>
                      </td>
                      <td><code>{r.employee_code}</code></td>
                      <td>{r.department_name || '—'}</td>
                      <td>{fmtDate(r.effective_date)}</td>
                      <td>{fmtINR(r.old_salary)}</td>
                      <td>
                        <strong style={{ color: '#059669' }}>
                          {fmtINR(r.increment_amount)}
                        </strong>
                        {r.increment_percentage > 0 && (
                          <span style={{ fontSize: '0.75rem', color: '#64748b', marginLeft: 6 }}>
                            ({Number(r.increment_percentage).toFixed(2)}%)
                          </span>
                        )}
                      </td>
                      <td><strong>{fmtINR(r.new_salary)}</strong></td>
                      <td>
                        <span className={`status-badge status-${r.status === 'approved' ? 'paid' : r.status === 'rejected' ? 'danger' : 'pending'}`}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={page}
              totalPages={p.totalPages}
              total={p.total}
              onPrev={() => setPage((prev) => Math.max(1, prev - 1))}
              onNext={() => setPage((prev) => Math.min(p.totalPages, prev + 1))}
            />
          </>
        )}
      </div>
    );
  }

  return null;
}

export default function Reports() {
  const { type = 'salary' } = useParams();
  const [data, setData] = useState([]);
  const [analysisData, setAnalysisData] = useState({ monthly: [], byDept: [] });
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState('table');

  useEffect(() => {
    setLoading(true);
    setData([]);
    setAnalysisData({ monthly: [], byDept: [] });

    if (type === 'analysis') {
      api
        .get('/reports/analysis')
        .then(({ data }) => setAnalysisData(data))
        .catch(console.error)
        .finally(() => setLoading(false));
    } else {
      api
        .get(`/reports/${type}`)
        .then(({ data }) => setData(data.data || []))
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [type]);

  const title = REPORT_TITLES[type] || 'Report';

  const chartData = (analysisData.byDept || []).filter(
    (d) => Number(d.total_salary) > 0
  );
  const totalSalary = chartData.reduce(
    (sum, d) => sum + Number(d.total_salary || 0),
    0
  );

  /* ============ EXPORT HANDLERS ============ */
  const handleAnalysisExcel = () => {
    const wb = XLSX.utils.book_new();

    const ws1 = XLSX.utils.json_to_sheet(
      analysisData.monthly.map((m) => ({
        Month: m.month_label,
        Records: m.total_records,
        Gross: m.gross,
        'Net Paid': m.net,
      }))
    );
    XLSX.utils.book_append_sheet(wb, ws1, 'Monthly');

    const ws2 = XLSX.utils.json_to_sheet(
      chartData.map((d) => ({
        Department: d.department_name,
        Employees: d.employee_count,
        'Total Salary': d.total_salary,
      }))
    );
    XLSX.utils.book_append_sheet(wb, ws2, 'Departments');

    XLSX.writeFile(wb, `payroll_analysis_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleAnalysisPDF = () => {
    exportToPDF({
      title: 'Payroll Analysis',
      meta: {
        'Total Records': analysisData.monthly.reduce(
          (s, m) => s + Number(m.total_records || 0),
          0
        ),
        'Total Departments': chartData.length,
      },
      chartElementId: 'analysis-charts',
      data: analysisData.monthly,
      columns: [
        { header: 'Month', key: 'month_label' },
        { header: 'Records', key: 'total_records' },
        { header: 'Gross', key: 'gross', format: (v) => fmtINR(v) },
        { header: 'Net Paid', key: 'net', format: (v) => fmtINR(v) },
      ],
      fileName: 'payroll_analysis',
      orientation: 'landscape',
    });
  };

  const handleSimpleExcel = () => {
    const columns = {
      salary: {
        'Employee Code': 'employee_code',
        'Employee Name': (r) => `${r.first_name} ${r.last_name || ''}`,
        Department: 'department_name',
        Date: (r) => fmtDate(r.payroll_month),
        'Basic Salary': 'basic_salary',
        Allowances: (r) => calcAllowances(r),
        'Gross Salary': 'gross_salary',
        Deductions: 'total_deductions',
        'Net Salary': 'net_salary',
        Status: 'status',
      },
      tds: {
        'Employee Code': 'employee_code',
        'Employee Name': (r) => `${r.first_name} ${r.last_name || ''}`,
        Department: 'department_name',
        Date: (r) => fmtDate(r.payroll_month),
        Type: 'deduction_type',
        'TDS Amount': 'deduction_amount',
      },
      bonus: {
        'Employee Code': 'employee_code',
        'Employee Name': (r) => `${r.first_name} ${r.last_name || ''}`,
        Department: 'department_name',
        Date: (r) => fmtDate(r.bonus_month),
        Type: 'bonus_type',
        Amount: 'bonus_amount',
        Status: 'status',
      },
      increment: {
        'Employee Code': 'employee_code',
        'Employee Name': (r) => `${r.first_name} ${r.last_name || ''}`,
        Department: 'department_name',
        Date: (r) => fmtDate(r.effective_date),
        'Old Salary': 'old_salary',
        Increment: 'increment_amount',
        'New Salary': 'new_salary',
        Status: 'status',
      },
    };

    const dataToExport = data.map((r) => {
      const row = {};
      Object.entries(columns[type] || {}).forEach(([label, key]) => {
        row[label] = typeof key === 'function' ? key(r) : r[key];
      });
      return row;
    });

    exportToExcel(dataToExport, `${type}_report`);
  };

  const handleSimplePDF = () => {
    const columnConfig = {
      salary: [
        { header: 'Code', key: 'employee_code' },
        {
          header: 'Employee',
          key: 'first_name',
          format: (v, r) => `${r.first_name} ${r.last_name || ''}`,
        },
        { header: 'Department', key: 'department_name', format: (v) => v || '—' },
        { header: 'Date', key: 'payroll_month', format: (v) => fmtDate(v) },
        { header: 'Basic', key: 'basic_salary', format: (v) => fmtINR(v) },
        {
          header: 'Allowances',
          key: 'allowances',
          format: (v, r) => fmtINR(calcAllowances(r)),
        },
        { header: 'Gross', key: 'gross_salary', format: (v) => fmtINR(v) },
        { header: 'Net', key: 'net_salary', format: (v) => fmtINR(v) },
      ],
      tds: [
        { header: 'Code', key: 'employee_code' },
        {
          header: 'Employee',
          key: 'first_name',
          format: (v, r) => `${r.first_name} ${r.last_name || ''}`,
        },
        { header: 'Department', key: 'department_name', format: (v) => v || '—' },
        { header: 'Date', key: 'payroll_month', format: (v) => fmtDate(v) },
        { header: 'Type', key: 'deduction_type' },
        { header: 'TDS', key: 'deduction_amount', format: (v) => fmtINR(v) },
      ],
      bonus: [
        { header: 'Code', key: 'employee_code' },
        {
          header: 'Employee',
          key: 'first_name',
          format: (v, r) => `${r.first_name} ${r.last_name || ''}`,
        },
        { header: 'Department', key: 'department_name', format: (v) => v || '—' },
        { header: 'Date', key: 'bonus_month', format: (v) => fmtDate(v) },
        { header: 'Type', key: 'bonus_type' },
        { header: 'Amount', key: 'bonus_amount', format: (v) => fmtINR(v) },
      ],
      increment: [
        { header: 'Code', key: 'employee_code' },
        {
          header: 'Employee',
          key: 'first_name',
          format: (v, r) => `${r.first_name} ${r.last_name || ''}`,
        },
        { header: 'Department', key: 'department_name', format: (v) => v || '—' },
        { header: 'Date', key: 'effective_date', format: (v) => fmtDate(v) },
        { header: 'Old', key: 'old_salary', format: (v) => fmtINR(v) },
        { header: 'Increment', key: 'increment_amount', format: (v) => fmtINR(v) },
        { header: 'New', key: 'new_salary', format: (v) => fmtINR(v) },
      ],
    };

    exportToPDF({
      title,
      meta: { 'Total Records': data.length },
      data,
      columns: columnConfig[type] || [],
      fileName: `${type}_report`,
    });
  };

  return (
    <div className="admin-dashboard">
      <div style={{ marginBottom: 12 }}>
        <BackButton label="Back" />
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span className="title-icon"><IconReport /></span>
            {title}
          </h1>
          <p className="page-subtitle">Detailed {title.toLowerCase()} view</p>
        </div>
        <div className="page-header-actions">
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'graphic' ? 'active' : ''}`}
              onClick={() => setViewMode('graphic')}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
              Graphic
            </button>
            <button
              className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <line x1="3" y1="9" x2="21" y2="9" />
                <line x1="3" y1="15" x2="21" y2="15" />
              </svg>
              Table
            </button>
          </div>

          {type === 'analysis' ? (
            <DownloadButton
              onExcel={handleAnalysisExcel}
              onPDF={handleAnalysisPDF}
            />
          ) : (
            <DownloadButton
              disabled={data.length === 0}
              onExcel={handleSimpleExcel}
              onPDF={handleSimplePDF}
            />
          )}
        </div>
      </div>

      {loading ? (
        <div className="loading-state">Loading...</div>
      ) : viewMode === 'graphic' ? (
        <GraphicView type={type} data={data} analysisData={analysisData} />
      ) : (
        <TableView type={type} data={data} analysisData={analysisData} title={title} />
      )}
    </div>
  );
}