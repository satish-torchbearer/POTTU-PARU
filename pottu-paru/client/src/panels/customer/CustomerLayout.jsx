import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../../components/shared/Navbar';
import Footer from '../../components/shared/Footer';

const CustomerLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] font-sans">
      <Navbar />
      <main className="flex-grow flex flex-col">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default CustomerLayout;
