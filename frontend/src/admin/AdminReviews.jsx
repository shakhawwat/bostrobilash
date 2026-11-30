import React, { useState, useEffect } from 'react';
import adminAccountingService from '../services/adminAccountingService';
import { Star, Check, X, Trash2, RefreshCw } from 'lucide-react';

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await adminAccountingService.getReviews();
      if (res.success) setReviews(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatus = async (id, status) => {
    try {
      await adminAccountingService.updateReviewStatus(id, status);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    try {
      await adminAccountingService.deleteReview(id);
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
            Customer Reviews & Ratings
          </h1>
          <p className="text-secondary small mb-0">
            Moderate and approve buyer feedback and star ratings displayed on product pages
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
          <h2 className="h6 fw-bold mb-0 text-dark">Reviews ({reviews.length})</h2>
        </div>
        <div className="table-responsive">
          <table className="table align-middle bb-admin-table table-hover mb-0">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>Customer Name & Phone</th>
                <th className="text-center">Rating</th>
                <th>Review Comment</th>
                <th className="text-center">Status</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-5 text-secondary">
                    <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                    Loading reviews...
                  </td>
                </tr>
              ) : reviews.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center text-secondary py-5">
                    No customer reviews to display.
                  </td>
                </tr>
              ) : (
                reviews.map((r) => (
                  <tr key={r._id}>
                    <td className="fw-semibold text-dark">{r.productName}</td>
                    <td>
                      <div className="text-dark fw-medium">{r.customerName}</div>
                      <div className="text-secondary small">{r.customerPhone}</div>
                    </td>
                    <td className="text-center">
                      <div className="text-warning d-inline-flex align-items-center fw-bold">
                        <Star size={16} fill="currentColor" className="me-1" />
                        <span>{r.rating} / 5</span>
                      </div>
                    </td>
                    <td className="text-secondary small">{r.comment}</td>
                    <td className="text-center">
                      <span className={`bb-status-badge ${r.status === 'approved' ? 'status-active' : 'status-pending'}`}>
                        {r.status === 'approved' ? 'Approved' : 'Pending'}
                      </span>
                    </td>
                    <td className="text-center">
                      <div className="d-flex justify-content-center gap-2">
                        {r.status !== 'approved' && (
                          <button
                            className="btn btn-sm btn-outline-success p-1 px-2"
                            title="Approve Review"
                            onClick={() => handleStatus(r._id, 'approved')}
                          >
                            <Check size={16} />
                          </button>
                        )}
                        <button
                          className="btn btn-sm btn-outline-danger p-1 px-2"
                          title="Delete Review"
                          onClick={() => handleDelete(r._id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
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
