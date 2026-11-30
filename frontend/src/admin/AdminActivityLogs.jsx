import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  History,
  Search,
  Filter,
  RefreshCw,
  Calendar,
  User,
  Shield,
  Download,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import adminRbacService from '../services/adminRbacService';

export default function AdminActivityLogs() {
  const { admin } = useOutletContext();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 50, total: 0, totalPages: 1 });

  const fetchLogs = async (page = 1) => {
    try {
      setLoading(true);
      const params = { page, limit: 50 };
      if (search.trim()) params.search = search.trim();
      if (moduleFilter) params.module = moduleFilter;
      if (actionFilter) params.action = actionFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await adminRbacService.getActivityLogs(params);
      if (res.success) {
        setLogs(res.logs || []);
        if (res.pagination) setPagination(res.pagination);
      }
    } catch (err) {
      console.error('Error fetching activity logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, [moduleFilter, actionFilter, startDate, endDate]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchLogs(1);
  };

  const exportCSV = () => {
    if (!logs.length) return;
    const headers = ['Timestamp', 'User', 'Module', 'Action', 'Entity', 'Description', 'Result', 'IP Address'];
    const rows = logs.map(l => [
      `"${new Date(l.createdAt).toLocaleString('en-US')}"`,
      `"${l.userName || 'System'}"`,
      `"${l.module}"`,
      `"${l.action}"`,
      `"${l.entityName || l.entityId || ''}"`,
      `"${(l.description || '').replace(/"/g, '""')}"`,
      `"${l.result}"`,
      `"${l.ipAddress || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `bostrobilash_activity_audit_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bb-admin-page p-3 p-md-4">
      {/* Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1" style={{ color: '#1F2937' }}>Activity History & Audit Trail</h2>
          <p className="text-muted mb-0" style={{ fontSize: '15px' }}>
            Comprehensive chronological log of administrator logins, changes, transactions, and security actions.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
          onClick={exportCSV}
          disabled={logs.length === 0}
          style={{ borderRadius: '8px', padding: '10px 18px', fontWeight: '600' }}
        >
          <Download size={16} />
          <span>Export Audit Log (CSV)</span>
        </button>
      </div>

      {/* Filters Card */}
      <div className="card shadow-sm border-0 mb-4" style={{ borderRadius: '10px', backgroundColor: '#FFFFFF' }}>
        <div className="card-body p-3">
          <div className="row g-2 align-items-center">
            <div className="col-12 col-lg-4">
              <form onSubmit={handleSearch} className="position-relative">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search user, action, description..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ height: '44px', paddingLeft: '38px', borderRadius: '8px' }}
                />
                <Search size={18} className="text-muted position-absolute" style={{ left: '12px', top: '13px' }} />
              </form>
            </div>

            <div className="col-6 col-md-3 col-lg-2">
              <select
                className="form-select"
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                style={{ height: '44px', borderRadius: '8px' }}
              >
                <option value="">All Modules</option>
                <option value="auth">Authentication</option>
                <option value="users">Team Members</option>
                <option value="roles">Roles & Perms</option>
                <option value="orders">Orders</option>
                <option value="invoices">Invoices / POS</option>
                <option value="inventory">Inventory</option>
                <option value="finance">Finance / Accounts</option>
                <option value="settings">Settings</option>
              </select>
            </div>

            <div className="col-6 col-md-3 col-lg-2">
              <input
                type="date"
                className="form-control"
                placeholder="From Date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{ height: '44px', borderRadius: '8px' }}
              />
            </div>

            <div className="col-6 col-md-3 col-lg-2">
              <input
                type="date"
                className="form-control"
                placeholder="To Date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={{ height: '44px', borderRadius: '8px' }}
              />
            </div>

            <div className="col-6 col-md-3 col-lg-2 text-end">
              <button
                type="button"
                className="btn btn-outline-secondary w-100 d-inline-flex align-items-center justify-content-center gap-2"
                onClick={() => fetchLogs(1)}
                style={{ height: '44px', borderRadius: '8px' }}
              >
                <RefreshCw size={16} />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="card shadow-sm border-0" style={{ borderRadius: '10px', backgroundColor: '#FFFFFF' }}>
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead style={{ backgroundColor: '#FAF8F5', borderBottom: '1px solid #E5E7EB' }}>
                <tr>
                  <th className="px-3 py-3" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563', width: '180px' }}>TIMESTAMP</th>
                  <th className="px-3 py-3" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563', width: '180px' }}>USER</th>
                  <th className="px-3 py-3" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563', width: '130px' }}>MODULE</th>
                  <th className="px-3 py-3" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563', width: '130px' }}>ACTION</th>
                  <th className="px-3 py-3" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563' }}>DESCRIPTION & TARGET</th>
                  <th className="px-3 py-3 text-center" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563', width: '100px' }}>RESULT</th>
                  <th className="px-3 py-3 text-end" style={{ fontSize: '13px', fontWeight: '700', color: '#4B5563', width: '140px' }}>IP ADDRESS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="text-center py-5 text-muted">
                      <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                      Loading audit logs...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-5 text-muted">
                      <History size={32} className="mb-2 d-block mx-auto text-secondary opacity-50" />
                      No activity logs match the selected filters.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => {
                    const isSuccess = log.result === 'success';
                    return (
                      <tr key={log._id}>
                        <td className="px-3 py-3 text-secondary small">
                          {new Date(log.createdAt).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit'
                          })}
                        </td>
                        <td className="px-3 py-3">
                          <div className="fw-semibold text-dark small">{log.userName || 'System'}</div>
                        </td>
                        <td className="px-3 py-3">
                          <span className="badge bg-light text-secondary border font-monospace" style={{ fontSize: '11px' }}>
                            {log.module}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <span className="badge bg-secondary-subtle text-dark small">
                            {log.action}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="small text-dark">{log.description}</div>
                          {log.entityName && (
                            <div className="text-muted small" style={{ fontSize: '11px' }}>
                              Target: <strong>{log.entityName}</strong> {log.entityId && `(${log.entityId})`}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-center">
                          {isSuccess ? (
                            <span className="badge bg-success-subtle text-success px-2 py-1" style={{ borderRadius: '6px', fontSize: '11px' }}>
                              Success
                            </span>
                          ) : (
                            <span className="badge bg-danger-subtle text-danger px-2 py-1" style={{ borderRadius: '6px', fontSize: '11px' }}>
                              Failure
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-end font-monospace small text-muted">
                          {log.ipAddress || '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="p-3 border-top d-flex justify-content-between align-items-center">
              <span className="text-muted small">
                Showing Page {pagination.page} of {pagination.totalPages} ({pagination.total} total logs)
              </span>
              <div className="btn-group btn-group-sm">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={pagination.page <= 1}
                  onClick={() => fetchLogs(pagination.page - 1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchLogs(pagination.page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
