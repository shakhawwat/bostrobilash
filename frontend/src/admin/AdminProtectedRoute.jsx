import React, { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import adminAuthService from '../services/adminAuthService';
import Loading from '../components/common/Loading';
import { hasPermission } from '../utils/permissionUtils';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export default function AdminProtectedRoute({ children, requiredPermission }) {
  const [authChecked, setAuthChecked] = useState(false);
  const [admin, setAdmin] = useState(null);

  useEffect(() => {
    let mounted = true;
    adminAuthService.getMe()
      .then((res) => {
        if (mounted && res && res.success && res.admin) {
          setAdmin(res.admin);
        }
      })
      .catch(() => {
        if (mounted) setAdmin(null);
      })
      .finally(() => {
        if (mounted) setAuthChecked(true);
      });

    return () => { mounted = false; };
  }, []);

  if (!authChecked) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light">
        <Loading text="Verifying administrator session..." />
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  // Enforce password change if mustChangePassword is true and current path isn't change-password
  if (admin.mustChangePassword && window.location.pathname !== '/admin/change-password') {
    return <Navigate to="/admin/change-password" replace />;
  }

  // Check required permission if specified
  if (requiredPermission && !hasPermission(requiredPermission, admin)) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light p-4">
        <div className="card shadow-sm border-0 text-center p-4 p-md-5" style={{ maxWidth: '480px', borderRadius: '12px' }}>
          <div className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle" style={{ width: '64px', height: '64px', backgroundColor: '#FEE2E2', color: '#DC2626' }}>
            <ShieldAlert size={32} />
          </div>
          <h4 className="fw-bold mb-2" style={{ color: '#1F2937' }}>Access Denied</h4>
          <p className="text-muted mb-4" style={{ fontSize: '15px' }}>
            You do not have permission to access this module (<code>{requiredPermission}</code>). Please contact your system administrator if you believe this is an error.
          </p>
          <div className="d-flex justify-content-center">
            <Link
              to="/admin"
              className="btn d-inline-flex align-items-center gap-2"
              style={{
                backgroundColor: '#650D23',
                color: '#FFFFFF',
                borderRadius: '8px',
                padding: '10px 20px',
                fontWeight: '600'
              }}
            >
              <ArrowLeft size={18} />
              Return to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Clone element with admin prop
  return React.cloneElement(children, { admin });
}
