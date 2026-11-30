import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/common/Button';
import adminAuthService from '../services/adminAuthService';
import { ArrowLeft, CheckCircle2, AlertCircle, KeyRound, Lock } from 'lucide-react';

export default function AdminChangePassword() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [csrfToken, setCsrfToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let mounted = true;
    adminAuthService.getCsrfToken()
      .then((res) => {
        if (mounted && res && res.csrfToken) setCsrfToken(res.csrfToken);
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('All fields are required.');
      return;
    }

    if (newPassword.length < 12) {
      setError('New password must be at least 12 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation password do not match.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(false);

      const res = await adminAuthService.changePassword(currentPassword, newPassword, csrfToken);
      if (res && res.success) {
        setSuccess(true);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        if (res.csrfToken) setCsrfToken(res.csrfToken);
      } else {
        setError(res.message || 'Password update failed.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Password update failed.');
      adminAuthService.getCsrfToken().then((r) => r?.csrfToken && setCsrfToken(r.csrfToken)).catch(() => {});
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bb-admin-page">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Change Admin Password
          </h1>
          <p className="text-secondary small mb-0">
            Keep your administrative account secure with a strong password (minimum 12 characters)
          </p>
        </div>
        <Link to="/admin" className="btn btn-outline-secondary d-flex align-items-center gap-2" style={{ height: '44px', fontWeight: 600 }}>
          <ArrowLeft size={18} />
          <span>Back to Dashboard</span>
        </Link>
      </div>

      <div className="bb-admin-card p-4 p-md-5 my-3" style={{ maxWidth: '520px' }}>
        <div className="d-flex align-items-center gap-2 mb-4 pb-2 border-bottom">
          <KeyRound size={22} style={{ color: 'var(--admin-primary, #650D23)' }} />
          <h2 className="h6 fw-bold mb-0 text-dark">
            Password Update Form
          </h2>
        </div>

        {success && (
          <div className="alert alert-success d-flex align-items-center gap-2 py-3 small mb-4" role="alert">
            <CheckCircle2 size={18} className="flex-shrink-0 text-success" />
            <div>Password updated successfully! Please use your new password next time you sign in.</div>
          </div>
        )}

        {error && (
          <div className="alert alert-danger d-flex align-items-center gap-2 py-3 small mb-4" role="alert">
            <AlertCircle size={18} className="flex-shrink-0 text-danger" />
            <div>{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small fw-bold text-secondary">Current Password *</label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-secondary">
                <Lock size={16} />
              </span>
              <input
                type="password"
                required
                className="form-control border-start-0"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
              />
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label small fw-bold text-secondary">New Password * (Min 12 characters)</label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-secondary">
                <Lock size={16} />
              </span>
              <input
                type="password"
                required
                minLength={12}
                className="form-control border-start-0"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter minimum 12 characters"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="form-label small fw-bold text-secondary">Confirm New Password *</label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-secondary">
                <Lock size={16} />
              </span>
              <input
                type="password"
                required
                minLength={12}
                className="form-control border-start-0"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-type new password"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            loading={loading}
            className="bb-btn-primary w-100"
            style={{ height: '46px' }}
          >
            Update Password
          </Button>
        </form>
      </div>
    </div>
  );
}
