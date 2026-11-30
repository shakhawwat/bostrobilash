import React from 'react';
import Container from './Container';
import Button from './Button';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <Container className="py-5">
          <div
            className="p-4 p-md-5 rounded-3 text-center mx-auto"
            style={{
              maxWidth: '560px',
              backgroundColor: 'var(--store-card, #202020)',
              border: '1px solid var(--store-border, #454545)',
              color: 'var(--store-text, #F5F5F5)'
            }}
          >
            <div
              className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
              style={{
                width: '64px',
                height: '64px',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                color: 'var(--store-error, #FCA5A5)'
              }}
            >
              <AlertTriangle size={32} />
            </div>

            <h2 className="h4 fw-bold mb-2" style={{ color: 'var(--store-heading, #FFFFFF)' }}>
              দুঃখিত! কোথাও একটি সমস্যা হয়েছে
            </h2>

            <p className="mb-4" style={{ color: 'var(--store-text-secondary, #D4D4D4)', fontSize: '0.95rem' }}>
              পৃষ্ঠাটি লোড করার সময় অপ্রত্যাশিত ত্রুটি ঘটেছে। পুনরায় চেষ্টা করুন বা পরবর্তীতে ফিরে আসুন।
            </p>

            <Button
              variant="primary"
              size="md"
              onClick={this.handleRetry}
              icon={<RefreshCw size={16} />}
            >
              পুনরায় চেষ্টা করুন
            </Button>
          </div>
        </Container>
      );
    }

    return this.props.children;
  }
}
