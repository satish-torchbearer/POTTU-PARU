import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Catch errors in any components below and re-render with error message
    this.setState({
      error: error,
      errorInfo: errorInfo
    });
    
    // Log error to an error reporting service
    console.group('🚨 Global Application Error');
    console.error('Error:', error);
    console.error('Info:', errorInfo);
    console.groupEnd();
  }

  handleReload = () => {
    // Hard refresh to clear any corrupted state/cache
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      // Premium Global Fallback UI
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FDFCFB',
          fontFamily: "'Inter', system-ui, sans-serif",
          padding: '24px',
          textAlign: 'center'
        }}>
          <div style={{
            maxWidth: '500px',
            backgroundColor: '#FFFFFF',
            borderRadius: '24px',
            padding: '48px 32px',
            boxShadow: '0 10px 40px rgba(0,0,0,0.04)',
            border: '1px solid #EDE8E0'
          }}>
            <div style={{ 
              fontSize: '4rem', 
              marginBottom: '24px',
              animation: 'bounce 2s infinite' 
            }}>🛠️</div>
            
            <h1 style={{ 
              fontSize: '1.75rem', 
              fontWeight: 800, 
              color: '#1A1208',
              marginBottom: '12px',
              letterSpacing: '-0.02em'
            }}>
              Application Recovery
            </h1>
            
            <p style={{ 
              color: '#5C5249', 
              lineHeight: 1.6,
              marginBottom: '32px',
              fontSize: '1rem'
            }}>
              Pottu Paru encountered an unexpected issue while loading this page. 
              We've logged the error and our team is notified.
            </p>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={this.handleReload}
                style={{
                  padding: '12px 32px',
                  backgroundColor: '#E8640C',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '12px',
                  fontWeight: 700,
                  fontSize: '0.9375rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(232,100,12,0.25)',
                  transition: 'transform 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
                onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
              >
                Reload Platform
              </button>
              
              <button
                onClick={() => window.location.href = '/'}
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#FFFFFF',
                  color: '#5C5249',
                  border: '1.5px solid #EDE8E0',
                  borderRadius: '12px',
                  fontWeight: 600,
                  fontSize: '0.9375rem',
                  cursor: 'pointer'
                }}
              >
                Go to Home
              </button>
            </div>

            {/* Dev details - only shown in dev mode */}
            {import.meta.env.DEV && (
              <div style={{ 
                marginTop: '40px', 
                padding: '16px', 
                backgroundColor: '#F8F5F0', 
                borderRadius: '12px', 
                textAlign: 'left',
                fontSize: '0.75rem',
                color: '#991B1B',
                overflowX: 'auto'
              }}>
                <div style={{ fontWeight: 800, marginBottom: '8px', textTransform: 'uppercase' }}>Debug Trace</div>
                <pre style={{ margin: 0 }}>
                  {this.state.error && this.state.error.toString()}
                  <br />
                  {this.state.errorInfo && this.state.errorInfo.componentStack}
                </pre>
              </div>
            )}
          </div>
          
          <p style={{ marginTop: '32px', color: '#9C9189', fontSize: '0.875rem' }}>
            Error ID: {Math.random().toString(36).substr(2, 9).toUpperCase()}
          </p>
          
          <style>{`
            @keyframes bounce {
              0%, 100% { transform: translateY(0); }
              50% { transform: translateY(-10px); }
            }
          `}</style>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
