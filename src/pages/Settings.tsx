import React, { useState } from 'react';
import { useAuth } from '../components/AuthProvider';
import { db } from '../lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { motion } from 'motion/react';
import { 
  Settings as SettingsIcon, 
  Map as MapIcon, 
  Navigation, 
  Bell, 
  Shield, 
  Smartphone, 
  Eye, 
  Compass,
  ArrowLeft,
  CheckCircle2
} from 'lucide-react';
import { toast } from '../components/ui/Toaster';

export function Settings({ onBack }: { onBack: () => void }) {
  const { user, stats } = useAuth();
  const [location, setLocation] = useState(stats.location || '');
  const [radius, setRadius] = useState(5);
  const [notifications, setNotifications] = useState(true);

  const saveSettings = async () => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'users', user.uid), {
        location: location,
        mapSettings: { radius, notifications }
      }, { merge: true });
      toast.success('Settings updated successfully!');
    } catch (err) {
      toast.error('Failed to save settings.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
          <ArrowLeft size={24} className="text-slate-600" />
        </button>
        <div>
          <h2 className="text-3xl font-black text-slate-800">Preferences</h2>
          <p className="text-slate-500 font-medium">Customize your EcoScan experience.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Left Col - Category Nav */}
        <div className="md:col-span-4 space-y-4">
           <div className="glass-panel p-2">
              {[
                { id: 'map', icon: MapIcon, label: 'Map & Ops' },
                { id: 'nav', icon: Navigation, label: 'Navigation' },
                { id: 'app', icon: Smartphone, label: 'App Settings' },
                { id: 'sec', icon: Shield, label: 'Privacy' },
              ].map(cat => (
                <button key={cat.id} className={`w-full flex items-center gap-3 p-4 rounded-2xl transition-all ${cat.id === 'map' ? 'bg-emerald-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}>
                  <cat.icon size={18} />
                  <span className="text-xs font-bold uppercase tracking-widest">{cat.label}</span>
                </button>
              ))}
           </div>
        </div>

        {/* Right Col - Settings Form */}
        <div className="md:col-span-8 space-y-8">
           {/* Map Settings */}
           <div className="glass-panel p-8 space-y-8">
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
                    <Compass size={24} />
                 </div>
                 <h3 className="text-lg font-black text-slate-800">Map & Collection Hobs</h3>
              </div>

              <div className="space-y-6">
                 <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400 pl-1">Primary Region</label>
                    <input 
                      type="text" 
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. California, USA"
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium"
                    />
                 </div>

                 <div className="space-y-4">
                    <div className="flex items-center justify-between">
                       <label className="text-xs font-black uppercase tracking-widest text-slate-400 pl-1">Search Radius (km)</label>
                       <span className="text-xs font-black text-emerald-600 px-3 py-1 bg-emerald-50 rounded-full">{radius}km</span>
                    </div>
                    <input 
                      type="range" 
                      min="1" 
                      max="50" 
                      value={radius}
                      onChange={(e) => setRadius(parseInt(e.target.value))}
                      className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                    />
                 </div>

                 <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="flex items-center gap-3">
                       <Bell size={20} className="text-slate-400" />
                       <div>
                          <p className="text-xs font-bold text-slate-700">Hub Notifications</p>
                          <p className="text-[10px] text-slate-400">Alert me when near new collection centers.</p>
                       </div>
                    </div>
                    <button 
                      onClick={() => setNotifications(!notifications)}
                      className={`w-12 h-6 rounded-full relative transition-colors ${notifications ? 'bg-emerald-500' : 'bg-slate-300'}`}
                    >
                       <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${notifications ? 'right-1' : 'left-1'}`} />
                    </button>
                 </div>
              </div>

              <button 
                onClick={saveSettings}
                className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-emerald-200 hover:bg-emerald-700 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={18} />
                Save Preferences
              </button>
           </div>

           {/* Navigation Mock */}
           <div className="glass-panel p-8 space-y-6">
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                    <Navigation size={24} />
                 </div>
                 <h3 className="text-lg font-black text-slate-800">Navigation Engine</h3>
              </div>

              <div className="space-y-4">
                 <p className="text-xs text-slate-500 leading-relaxed font-medium">Select your preferred routing engine for collection hub navigation.</p>
                 <div className="grid grid-cols-2 gap-4">
                    {['Google Maps', 'Apple Maps', 'Waze', 'In-App Atlas'].map(engine => (
                      <button key={engine} className={`p-4 rounded-2xl border text-xs font-bold transition-all ${engine === 'Google Maps' ? 'bg-white border-emerald-500 text-emerald-600 shadow-md' : 'bg-slate-50 border-slate-100 text-slate-400 hover:bg-white'}`}>
                        {engine}
                      </button>
                    ))}
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
