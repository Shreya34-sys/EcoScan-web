import React, { useState } from 'react';
import { AuthProvider, useAuth } from './components/AuthProvider';
import { loginWithGoogle } from './lib/firebase';
import { Home, Scanner, Dashboard, Centers, Chat, Leaderboard, Profile, History, Settings, Auth } from './pages';
import { Nav } from './components/Nav';
import { AnimatePresence, motion } from 'motion/react';
import { Toaster } from './components/ui/Toaster';

function AppContent() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState('home');
  const [authRedirect, setAuthRedirect] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-emerald-50">
        <motion.div 
          animate={{ scale: [1, 1.1, 1], rotate: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="text-emerald-600 text-4xl"
        >
          ♻️
        </motion.div>
      </div>
    );
  }

  const protectedPages = ['profile', 'history', 'settings'];

  const handleStartScan = async () => {
    setCurrentPage('scanner');
  };

  const renderPage = () => {
    // If trying to access a protected page while not logged in, force Auth
    const isProtected = protectedPages.includes(currentPage);
    if (!user && isProtected) {
      return <Auth onAuthSuccess={() => setCurrentPage(authRedirect || 'scanner')} />;
    }

    switch (currentPage) {
      case 'home': return <Home onStartScan={handleStartScan} />;
      case 'auth': return <Auth onAuthSuccess={() => {
        const next = authRedirect || 'scanner';
        setAuthRedirect(null);
        setCurrentPage(next);
      }} />;
      case 'scanner': return <Scanner setPage={setCurrentPage} />;
      case 'dashboard': return <Dashboard />;
      case 'map': return <Centers />;
      case 'chat': return <Chat />;
      case 'leaderboard': return <Leaderboard />;
      case 'profile': return <Profile setPage={setCurrentPage} />;
      case 'history': return <History onBack={() => setCurrentPage('profile')} />;
      case 'settings': return <Settings onBack={() => setCurrentPage('profile')} />;
      default: return <Home onStartScan={handleStartScan} />;
    }
  };

  return (
    <div className="min-h-screen font-sans pb-20 md:pb-0 md:pt-16">
      <Nav current={currentPage} setPage={setCurrentPage} />
      
      <main className="max-w-6xl mx-auto px-6 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>
      
      <Toaster />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

