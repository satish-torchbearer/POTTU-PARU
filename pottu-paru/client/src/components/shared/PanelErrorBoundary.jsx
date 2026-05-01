import React from 'react';
import ErrorState from './ErrorState';

class PanelErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log to analytics or console
    console.group('🛡️ PanelErrorBoundary caught an error');
    console.error('Error:', error);
    console.error('Component Stack:', errorInfo.componentStack);
    console.groupEnd();
    
    // You could send this to a logging service here
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
    // Optional: window.location.reload() for harder reset
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px 20px' }}>
          <ErrorState 
            title="Section Temporarily Unavailable" 
            message="We encountered an issue loading this part of the panel. Please try refreshing or contact support if the issue persists."
            onRetry={this.handleRetry}
          />
          {import.meta.env.DEV && (
            <details style={{ 
              marginTop: '20px', 
              padding: '16px', 
              backgroundColor: '#FEF2F2', 
              borderRadius: '12px', 
              fontSize: '0.75rem',
              color: '#991B1B',
              textAlign: 'left'
            }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Debug Info (Dev Only)</summary>
              <pre style={{ whiteSpace: 'pre-wrap', marginTop: '10px' }}>
                {this.state.error?.toString()}
              </pre>
            </details>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default PanelErrorBoundary;
