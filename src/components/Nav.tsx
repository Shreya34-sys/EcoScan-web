import React from 'react';
import { Home as HomeIcon, Camera, LayoutDashboard, MapPin, MessageCircle, User as UserIcon, Trophy } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { loginWithGoogle, auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { toast } from './ui/Toaster';

export function Nav({ current, setPage }: { current: string, setPage: (p: string) => void }) {
  const { user, stats } = useAuth();

  const navItems = [
    { id: 'home', icon: HomeIcon, label: 'Home' },
    { id: 'scanner', icon: Camera, label: 'Scan' },
    { id: 'dashboard', icon: LayoutDashboard, label: 'Stats' },
    { id: 'leaderboard', icon: Trophy, label: 'Rank' },
    { id: 'map', icon: MapPin, label: 'Map' },
    { id: 'chat', icon: MessageCircle, label: 'AI' },
  ];

  const handleNavClick = async (pageId: string) => {
    const isProtected = ['profile', 'history', 'settings'].includes(pageId);
    if (!user && isProtected) {
      toast.info('Login required to access this feature');
      setPage('auth');
      return;
    }
    setPage(pageId);
  };

  const handleLogin = () => {
    setPage('auth');
  };

  return (
    <>
      {/* Desktop Header */}
      <header className="hidden md:flex fixed top-0 inset-x-0 h-16 bg-white/40 backdrop-blur-xl border-b border-slate-200/60 z-50 px-8 items-center justify-between">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setPage('home')}>
          <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-white">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800">EcoScan</span>
        </div>

        <nav className="flex bg-slate-200/50 p-1 rounded-full border border-slate-100">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all ${
                current === item.id 
                ? 'bg-white text-emerald-600 shadow-sm' 
                : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-6 border-l border-slate-200 pl-6">
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Eco Score</p>
            <p className="text-sm font-bold text-emerald-600 leading-none">{stats.ecoScore.toLocaleString()}</p>
          </div>
          {user ? (
            <div 
              onClick={() => handleNavClick('profile')}
              className={`w-10 h-10 rounded-full border-2 shadow-sm overflow-hidden flex items-center justify-center cursor-pointer transition-all ${
                current === 'profile' ? 'border-emerald-500 scale-110 shadow-emerald-100 shadow-md' : 'border-white'
              }`}
            >
               <img src={user.photoURL || ''} alt="user" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
          ) : (
            <button 
              onClick={handleLogin}
              className="w-10 h-10 rounded-full bg-slate-300 border-2 border-white shadow-sm overflow-hidden flex items-center justify-center transition-all hover:bg-slate-400 active:scale-95"
            >
              <UserIcon size={20} className="text-white" />
            </button>
          )}
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 h-16 bg-white/60 backdrop-blur-xl border-t border-slate-200/60 z-50 flex items-center justify-around px-4 pb-safe">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => handleNavClick(item.id)}
            className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl transition-all ${
              current === item.id 
              ? 'text-emerald-600 bg-emerald-50' 
              : 'text-slate-400'
            }`}
          >
            <item.icon size={20} strokeWidth={current === item.id ? 2.5 : 2} />
          </button>
        ))}
      </nav>
    </>
  );
}
