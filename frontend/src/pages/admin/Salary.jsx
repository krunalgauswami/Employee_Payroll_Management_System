import { useEffect, useState } from 'react';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import { IconSearch, IconSalary } from '../../components/icons';
import '../../styles/admin-crud.css';

export default function Salary() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  // ✅ પેજિનેશન સ્ટેટ
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setLoading(true);
    api.get('/salary')
      .then(({ data }) => setItems(data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = items.filter((e) => {
    const s = search.toLowerCase();
    return (
      !s ||
      e.first_name?.toLowerCase().includes(s) ||
      e.last_name?.toLowerCase().includes(s) ||
      e.employee_code?.toLowerCase().includes(s)
    );
  });

  // ✅ પેજિનેશન લોજિક
  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const indexOfLastItem = page * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filtered.slice(indexOfFirstItem, indexOfLastItem);

  const calcGross = (r) => Number(r.gross_salary || 0);
  const calcPF = (r) => (Number(r.basic_salary || 0) * Number(r.pf_percentage || 12)) / 100;
  const calcNet = (r) => calcGross(r) - calcPF(r) - Number(r.professional_tax || 0);

  return (
    <div className="admin-dashboard">
      <div style={{ marginBottom: 12 }}>
        <BackButton label="Back" />
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span className="title-icon"><IconSalary /></span>
            Salary Overview
          </h1>
          <p className="page-subtitle">Employee salary — gross, deductions, net</p>
        </div>
      </div>

      <div className="filters-bar">
        <div className="filter-search">
          <IconSearch />
          <input
            placeholder="Search by name or code..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      <div className="dashboard-card">
        <div className="card-header"><h3>Salary Details ({filtered.length})</h3></div>

        {loading ? (
          <div className="loading-state">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><IconSalary /></div>
            <h3>No salary data</h3>
          </div>
        ) : (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Gross</th>
                    <th>PF</th>
                    <th>Prof. Tax</th>
                    <th>Net Salary</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((r) => {
                    const gross = calcGross(r);
                    const pf = calcPF(r);
                    const pt = Number(r.professional_tax || 0);
                    const net = calcNet(r);
                    return (
                      <tr key={r.employee_id}>
                        <td>
                          <div className="employee-cell">
                            <div className="emp-avatar">
                              {r.photo ? (
                                <img 
                                  src={r.photo} 
                                  alt={r.first_name}
                                  onError={(evt) => {
                                    evt.target.style.display = 'none';
                                    evt.target.parentNode.textContent = `${r.first_name?.[0] || ''}${r.last_name?.[0] || ''}`;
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
                        <td>{r.department_name || '—'}</td>
                        <td>₹{gross.toLocaleString('en-IN')}</td>
                        <td style={{ color: '#dc2626' }}>₹{pf.toFixed(2)}</td>
                        <td style={{ color: '#dc2626' }}>₹{pt.toLocaleString('en-IN')}</td>
                        <td><strong style={{ color: '#059669', fontSize: '0.95rem' }}>₹{net.toLocaleString('en-IN')}</strong></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* ✅ પેજિનેશન */}
            <div className="pagination">
              <div className="pagination-info">Page {page} of {totalPages} • Total: {filtered.length}</div>
              <div className="pagination-controls">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
                <span className="page-current">{page}</span>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next →</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}