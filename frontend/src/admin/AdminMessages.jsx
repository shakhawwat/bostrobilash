import React, { useState, useEffect } from 'react';
import adminAccountingService from '../services/adminAccountingService';
import { Mail, Check, RefreshCw } from 'lucide-react';

export default function AdminMessages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await adminAccountingService.getContactMessages();
      if (res.success) setMessages(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await adminAccountingService.updateContactMessageStatus(id, { status: 'read' });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Contact Inquiries & Feedback
          </h1>
          <p className="text-secondary small mb-0">
            Messages sent by website visitors through the public contact form
          </p>
        </div>
        <button
          className="bb-btn-primary d-flex align-items-center gap-2"
          onClick={loadData}
          style={{ height: '44px' }}
        >
          <RefreshCw size={18} /> Refresh
        </button>
      </div>

      <div className="bb-admin-card overflow-hidden">
        <div className="p-3 border-bottom">
          <h2 className="h6 fw-bold mb-0 text-dark">Inquiries ({messages.length})</h2>
        </div>
        <div className="table-responsive">
          <table className="table align-middle bb-admin-table table-hover mb-0">
            <thead>
              <tr>
                <th>Visitor</th>
                <th>Subject</th>
                <th>Message Content</th>
                <th>Date Received</th>
                <th className="text-center">Status</th>
                <th className="text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-5 text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading messages...
                  </td>
                </tr>
              ) : messages.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center text-secondary py-5">
                    No contact messages received.
                  </td>
                </tr>
              ) : (
                messages.map((m) => (
                  <tr key={m._id}>
                    <td>
                      <div className="fw-semibold text-dark">{m.name}</div>
                      <div className="text-secondary small">{m.phone} {m.email ? `• ${m.email}` : ''}</div>
                    </td>
                    <td className="fw-medium text-dark">{m.subject}</td>
                    <td className="text-secondary small" style={{ maxWidth: '320px' }}>{m.message}</td>
                    <td className="text-secondary small">
                      {new Date(m.createdAt).toLocaleDateString('en-US', { dateStyle: 'medium' })}
                    </td>
                    <td className="text-center">
                      <span className={`bb-status-badge ${m.status === 'read' ? 'status-inactive' : 'status-pending'}`}>
                        {m.status === 'read' ? 'Read' : 'New'}
                      </span>
                    </td>
                    <td className="text-center">
                      {m.status !== 'read' ? (
                        <button
                          className="btn btn-sm btn-outline-secondary p-1 px-2 d-inline-flex align-items-center gap-1"
                          title="Mark as Read"
                          onClick={() => handleMarkRead(m._id)}
                        >
                          <Check size={16} /> Mark Read
                        </button>
                      ) : (
                        <span className="text-secondary small">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
