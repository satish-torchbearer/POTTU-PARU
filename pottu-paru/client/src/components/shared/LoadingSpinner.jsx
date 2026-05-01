const LoadingSpinner = () => {
  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-3 border-brand-gray200 rounded-full mx-auto mb-4" style={{ borderTopColor: '#E8640C', animation: 'spin 0.7s linear infinite', borderWidth: '3px' }}></div>
        <p className="text-brand-gray400 text-sm">Loading...</p>
      </div>
    </div>
  );
};

export default LoadingSpinner;
