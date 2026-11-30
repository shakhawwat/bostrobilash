import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, AlertCircle } from 'lucide-react';
import adminAuthService from '../services/adminAuthService';
import BrandLogo from '../components/common/BrandLogo';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/admin';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    try {
      setLoading(true);
      const csrf = await adminAuthService.getCsrfToken();
      await adminAuthService.login(email.trim(), password, csrf.csrfToken);
      navigate(from, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Invalid email or password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="d-flex align-items-center justify-content-center min-vh-100 p-3"
      style={{ backgroundColor: '#F5F6F8', fontFamily: 'Inter, sans-serif' }}
    >
      <div
        className="card shadow-sm border-0 p-4 p-md-5"
        style={{ width: '100%', maxWidth: '440px', backgroundColor: '#FFFFFF', borderRadius: '12px' }}
      >
        {/* Brand Header */}
        <div className="text-center mb-4">
          <div className="d-flex justify-content-center mb-2">
            <BrandLogo />
          </div>
          <h1 className="h4 fw-bold mt-2" style={{ color: '#1F2937' }}>
            Store Administrator
          </h1>
          <p className="text-secondary small mb-0">
            Sign in to manage products, orders, inventory and accounts
          </p>
        </div>

        {error && (
          <div
            className="alert d-flex align-items-center gap-2 py-2 px-3 mb-4 rounded"
            style={{ backgroundColor: '#FDECEC', color: '#B91C1C', border: '1px solid #FCA5A5' }}
            role="alert"
          >
            <AlertCircle size={18} className="flex-shrink-0" />
            <div className="small">{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Email field */}
          <div className="mb-3">
            <label className="form-label small fw-semibold" style={{ color: '#1F2937' }}>
              Email Address
            </label>
            <div className="input-group">
              <span className="input-group-text bg-white" style={{ borderColor: '#9CA3AF' }}>
                <Mail size={18} color="#6B7280" />
              </span>
              <input
                type="email"
                className="form-control"
                style={{ height: '46px', borderColor: '#9CA3AF', fontSize: '15px' }}
                placeholder="admin@bostrobilash.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          {/* Password field */}
          <div className="mb-4">
            <label className="form-label small fw-semibold" style={{ color: '#1F2937' }}>
              Password
            </label>
            <div className="input-group">
              <span className="input-group-text bg-white" style={{ borderColor: '#9CA3AF' }}>
                <Lock size={18} color="#6B7280" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                style={{ height: '46px', borderColor: '#9CA3AF', fontSize: '15px' }}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="btn btn-outline-secondary"
                style={{ borderColor: '#9CA3AF' }}
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn w-100 fw-bold py-2 shadow-sm"
            style={{
              height: '46px',
              backgroundColor: '#650D23',
              borderColor: '#650D23',
              color: '#FFFFFF',
              fontSize: '16px'
            }}
            disabled={loading}
          >
            {loading ? 'Verifying...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="text-center mt-4 pt-3 border-top">
          <a
            href="/"
            className="text-decoration-none small text-secondary"
          >
            ← Back to Customer Website
          </a>
        </div>
      </div>
    </div>
  );
}
