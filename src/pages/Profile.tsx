import React from 'react';
import { useAuth, BADGE_DEFINITIONS } from '../components/AuthProvider';
import { motion } from 'motion/react';
import { User, Mail, MapPin, Award, Calendar, LogOut, ChevronRight, History, Settings } from 'lucide-react';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';

export function Profile({ setPage }: { setPage: (p: string) => void }) {
  const { user, stats } = useAuth();

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
        <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center text-slate-300">
          <User size={48} />
        </div>
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Access Restricted</h2>
        <p className="text-slate-500 max-w-xs">Join our community to track your impact, earn badges, and see your history.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-10">
      {/* Header Profile Card */}
      <div className="glass-panel p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        
        <div className="flex flex-col md:flex-row items-center gap-8 relative z-10">
          <div className="relative group">
            <div className="w-28 h-28 rounded-[2.5rem] overflow-hidden border-4 border-white shadow-2xl">
              <img 
                src={user.photoURL || `https://picsum.photos/seed/${user.uid}/200`} 
                alt={user.displayName || 'User'} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white p-2 rounded-xl shadow-lg border-2 border-white">
              <Award size={20} />
            </div>
          </div>

          <div className="text-center md:text-left flex-1 space-y-1">
            <h2 className="text-3xl font-black text-slate-800 tracking-tight">{user.displayName}</h2>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-slate-500 font-medium text-sm">
              <div className="flex items-center gap-1.5 px-3 py-1 bg-white/50 rounded-full border border-slate-100">
                <Mail size={14} className="text-slate-400" />
                {user.email}
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1 bg-white/50 rounded-full border border-slate-100">
                <MapPin size={14} className="text-emerald-500" />
                {stats.location || 'Eco Citizen'}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
             <button 
              onClick={() => signOut(auth)}
              className="px-6 py-3 bg-red-50 text-red-600 rounded-2xl font-bold flex items-center gap-2 hover:bg-red-100 transition-all active:scale-95"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-8 border-t border-slate-100">
            {[
              { label: 'Eco Score', value: stats.ecoScore, color: 'text-emerald-600' },
              { label: 'Total Scans', value: stats.totalItemsScanned, color: 'text-blue-600' },
              { label: 'Saved co2', value: `${stats.co2Saved.toFixed(1)}kg`, color: 'text-orange-600' },
              { label: 'Badges', value: stats.badges.length, color: 'text-amber-600' },
            ].map(stat => (
              <div key={stat.label} className="text-center md:text-left">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">{stat.label}</p>
                <p className={`text-xl font-black ${stat.color}`}>{stat.value}</p>
              </div>
            ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Navigation Section */}
        <div className="space-y-4">
           <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 pl-2">Account Actions</h3>
           <div className="glass-panel overflow-hidden border border-white">
              <button 
                onClick={() => setPage('history')}
                className="w-full flex items-center justify-between p-5 hover:bg-slate-50 transition-colors group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                    <History size={20} />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-slate-800">Scan History</p>
                    <p className="text-[10px] text-slate-400 font-medium">View your past waste analysis</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-300 group-hover:translate-x-1 transition-transform" />
              </button>

              <div className="h-px bg-slate-50 mx-5" />

              <button 
                onClick={() => setPage('settings')}
                className="w-full flex items-center justify-between p-5 hover:bg-slate-50 transition-colors group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-slate-100 text-slate-600 rounded-xl flex items-center justify-center">
                    <Settings size={20} />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-slate-800">Preferences</p>
                    <p className="text-[10px] text-slate-400 font-medium">Configure map & navigation</p>
                  </div>
                </div>
                <ChevronRight size={18} className="text-slate-300 group-hover:translate-x-1 transition-transform" />
              </button>
           </div>
        </div>

        {/* Badges Preview */}
        <div className="space-y-4">
          <div className="flex items-center justify-between pl-2">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">Rare Badges</h3>
            <button onClick={() => setPage('dashboard')} className="text-[10px] font-bold text-emerald-600 hover:underline">View All</button>
          </div>
          <div className="glass-panel p-6 bg-emerald-50/30 border border-emerald-100 border-dashed">
            <div className="flex gap-4 overflow-x-auto pb-2 custom-scrollbar">
              {BADGE_DEFINITIONS.slice(0, 3).map(badge => {
                 const isUnlocked = stats.badges.includes(badge.id);
                 return (
                   <div key={badge.id} className="flex-shrink-0 flex flex-col items-center gap-2">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-sm border-2 border-white transition-all ${
                        isUnlocked ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-300 grayscale'
                      }`}>
                         {isUnlocked ? badge.icon : '🔒'}
                      </div>
                      <span className="text-[9px] font-black text-slate-400 uppercase">{badge.label.split(' ')[0]}</span>
                   </div>
                 );
              })}
              {stats.badges.length === 0 && (
                <div className="w-full h-14 flex items-center justify-center text-xs text-slate-400 font-medium">
                  Scan items to start collecting!
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
