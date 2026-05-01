import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../../components/shared/Navbar';
import Footer from '../../components/shared/Footer';
import AIAssistant from '../../components/customer/AIAssistant';
import PanelErrorBoundary from '../../components/shared/PanelErrorBoundary';
import FloatingCartBar from '../../components/shared/FloatingCartBar';

const CustomerLayout = () => {
  const location = useLocation();
  // Hide floating cart on pages that have their own cart UI
  const hideCartBar = ['/cart', '/checkout'].some(p => location.pathname.startsWith(p));

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: 'var(--bg-primary)',
      overflowX: 'hidden',
    }}>
      <Navbar />
      <AIAssistant />
      <main style={{ flex: 1 }}>
        <PanelErrorBoundary>
          <Outlet />
        </PanelErrorBoundary>
      </main>
      {!hideCartBar && <FloatingCartBar />}
      <Footer />
    </div>
  );
};

export default CustomerLayout;
