const LoadingSpinner = () => {
  return (
    <div className="page-center">
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 1.5rem' }}></div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem' }}>Loading...</p>
      </div>
    </div>
  );
};

export default LoadingSpinner;
