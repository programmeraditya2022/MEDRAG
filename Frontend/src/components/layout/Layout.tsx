import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MedicalSafetyBanner } from './MedicalSafetyBanner';
import { ToastContainer } from '../ui/ToastContainer';

export const Layout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7FAFC] dark:bg-[#07111F] text-[#0F172A] dark:text-[#F8FAFC] flex flex-col font-sans transition-colors duration-200">
      {/* Toast notifications */}
      <ToastContainer />

      {/* Global Medical Safety Banner */}
      

      <div className="flex flex-1 relative">
        {/* Sidebar */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Content Wrapper */}
        <div className="flex-1 flex flex-col min-w-0 lg:pl-72 transition-all duration-200">
          <MedicalSafetyBanner />
          <Navbar onToggleSidebar={() => setSidebarOpen(prev => !prev)} />

          {/* Main Page Content */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-up">
            <Outlet />
          </main>

          <Footer />
        </div>
      </div>
    </div>
  );
};
