import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, Info } from 'lucide-react';
import AdminPageHeader from './AdminPageHeader';

export default function AdminPlaceholderPage({
  title,
  moduleName,
  milestone,
  description,
  icon: Icon
}) {
  return (
    <div className="container-fluid p-0">
      <AdminPageHeader
        title={title}
        subtitle={`${moduleName} Module`}
      >
        <Link to="/admin" className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1">
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </Link>
      </AdminPageHeader>

      <div className="card border-0 shadow-sm rounded-3 p-5 text-center bg-white my-3">
        <div
          className="rounded-circle d-inline-flex align-items-center justify-content-center mx-auto mb-3"
          style={{ width: '64px', height: '64px', backgroundColor: '#F5F6F8', color: 'var(--admin-primary, #650D23)' }}
        >
          {Icon ? <Icon size={32} /> : <Clock size={32} />}
        </div>

        <h2 className="h4 fw-bold mb-2" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
          {title} Module
        </h2>

        <p className="text-muted mx-auto mb-4" style={{ maxWidth: '480px', lineHeight: 1.6 }}>
          {description || `${moduleName} management will be linked in milestone (${milestone}). No placeholder actions are currently active.`}
        </p>

        <div className="d-inline-flex align-items-center justify-content-center gap-2 p-2 px-3 rounded-pill bg-light border text-muted small mx-auto">
          <Info size={16} className="text-primary" />
          <span>Scheduled Milestone: <strong>{milestone}</strong></span>
        </div>
      </div>
    </div>
  );
}
