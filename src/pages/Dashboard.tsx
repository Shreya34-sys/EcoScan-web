import React, { useState, useEffect, useMemo } from 'react';
import { useAuth, BADGE_DEFINITIONS } from '../components/AuthProvider';
import { db } from '../lib/firebase';
import { collection, query, orderBy, limit, onSnapshot, where, Timestamp } from 'firebase/firestore';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area 
} from 'recharts';
import { Leaf, Droplets, Wind, TrendingUp, Trophy, Award, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { handleFirestoreError } from '../lib/error-handler';

interface ScanRecord {
  id: string;
  wasteType: string;
  recyclability: string;
  timestamp: any;
  co2SavedKg?: number;
  waterSavedLiters?: number;
}

export function Dashboard() {
  const { stats, user } = useAuth();
  const [recentScans, setRecentScans] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      // Load guest history
      const localHistoryString = localStorage.getItem('scan_history');
      const localHistory = localHistoryString ? JSON.parse(localHistoryString) : [];
      setRecentScans(localHistory.map((s: any, i: number) => ({
        id: `guest-${i}`,
        ...s,
        timestamp: { toDate: () => new Date(s.timestamp) } 
      })));
      setLoading(false);
      return;
    }

    // Fetch scans from the last 30 days to have enough data for charts
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const q = query(
      collection(db, 'users', user.uid, 'scans'),
      where('timestamp', '>=', Timestamp.fromDate(thirtyDaysAgo)),
      orderBy('timestamp', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as ScanRecord));
      setRecentScans(data);
      setLoading(false);
    }, (error) => {
      if (user) {
        handleFirestoreError(error, 'list', `users/${user.uid}/scans`);
      }
    });

    return () => unsubscribe();
  }, [user]);

  const weeklyData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(now.getDate() - i);
      return {
        name: days[d.getDay()],
        dateStr: d.toDateString(),
        items: 0,
        co2: 0
      };
    }).reverse();

    recentScans.forEach(scan => {
      const scanDate = scan.timestamp?.toDate ? scan.timestamp.toDate() : new Date(scan.timestamp);
      const scanDateStr = scanDate.toDateString();
      const dayData = last7Days.find(d => d.dateStr === scanDateStr);
      if (dayData) {
        dayData.items += 1;
        dayData.co2 += (scan.co2SavedKg || 0.5);
      }
    });

    return last7Days;
  }, [recentScans]);

  const wasteDistribution = useMemo(() => {
    const counts: Record<string, number> = {
      'Recyclable': 0,
      'Organic': 0,
      'E-Waste': 0,
      'Hazardous': 0,
      'Trash': 0
    };

    recentScans.forEach(scan => {
      if (counts[scan.recyclability] !== undefined) {
        counts[scan.recyclability]++;
      } else {
        counts['Trash']++;
      }
    });

    const total = recentScans.length || 1;
    return [
      { name: 'Recyclable', value: counts['Recyclable'], color: '#10b981' },
      { name: 'Organic', value: counts['Organic'], color: '#f59e0b' },
      { name: 'E-Waste', value: counts['E-Waste'], color: '#3b82f6' },
      { name: 'Hazardous', value: counts['Hazardous'], color: '#ef4444' },
      { name: 'Trash', value: counts['Trash'], color: '#64748b' },
    ].map(item => ({
      ...item,
      percentage: Math.round((item.value / total) * 100)
    }));
  }, [recentScans]);

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800">Impact Dashboard</h2>
          <p className="text-slate-500">You're making a world of difference, {user?.displayName?.split(' ')[0] || 'Warrior'}.</p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-2xl shadow-lg border border-white/20">
          <Trophy size={20} className="text-yellow-400" />
          <span className="font-bold">Eco Score: {stats.ecoScore}</span>
        </div>
      </div>

      {/* Hero Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          whileHover={{ y: -5 }}
          className="glass-panel p-6 flex flex-col justify-between h-40 border-l-4 border-l-emerald-500"
        >
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">CO₂ Offset</div>
          <div>
            <div className="text-4xl font-black text-slate-800 tracking-tighter">{stats.co2Saved.toFixed(1)}kg</div>
            <p className="text-[10px] font-medium text-emerald-600 mt-1 uppercase tracking-wide">
              Equivalent to {((stats.co2Saved * 0.1)).toFixed(1)} trees planted
            </p>
          </div>
          <Wind className="absolute right-6 top-6 w-8 h-8 text-emerald-100" />
        </motion.div>

        <motion.div 
          whileHover={{ y: -5 }}
          className="glass-panel p-6 flex flex-col justify-between h-40 border-l-4 border-l-blue-500"
        >
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Water Saved</div>
          <div>
            <div className="text-4xl font-black text-slate-800 tracking-tighter">{stats.waterSaved.toFixed(0)}L</div>
            <p className="text-[10px] font-medium text-blue-600 mt-1 uppercase tracking-wide">
              Enough for {(stats.waterSaved / 8).toFixed(0)} showers
            </p>
          </div>
          <Droplets className="absolute right-6 top-6 w-8 h-8 text-blue-100" />
        </motion.div>

        <motion.div 
          whileHover={{ y: -5 }}
          className="glass-panel p-6 flex flex-col justify-between h-40 border-l-4 border-l-slate-800"
        >
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Items Scanned</div>
          <div>
            <div className="text-4xl font-black text-slate-800 tracking-tighter">{stats.totalItemsScanned}</div>
            <p className="text-[10px] font-medium text-slate-400 mt-1 uppercase tracking-wide">Total waste processed</p>
          </div>
          <Leaf className="absolute right-6 top-6 w-8 h-8 text-slate-100" />
        </motion.div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel p-8 space-y-6 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold flex items-center gap-2 text-slate-700">
              <TrendingUp size={18} className="text-emerald-500" />
              Weekly Progress
            </h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Real-time</span>
          </div>
          
          {loading ? (
             <div className="h-64 flex flex-col items-center justify-center text-slate-300">
                <Loader2 className="animate-spin mb-2" size={24} />
                <span className="text-[10px] font-black uppercase tracking-widest">Syncing Progress...</span>
             </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={weeklyData}>
                  <defs>
                    <linearGradient id="colorItems" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#64748b', fontWeight: 600}} />
                  <YAxis hide />
                  <Tooltip 
                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)', background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(8px)' }}
                    labelStyle={{ fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="items" stroke="#10b981" strokeWidth={4} fillOpacity={1} fill="url(#colorItems)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="glass-panel p-8 space-y-6">
          <h3 className="text-base font-bold flex items-center gap-2 text-slate-700">
            <TrendingUp size={18} className="text-emerald-500" />
            Waste Portfolio
          </h3>
          <div className="h-64 w-full flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={wasteDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={85}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {wasteDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip 
                   contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] uppercase font-bold text-slate-400">Total Scans</span>
              <span className="text-2xl font-black text-slate-800">{recentScans.length}</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {wasteDistribution.slice(0, 4).map(item => (
              <div key={item.name} className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl border border-slate-100">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-[10px] font-bold text-slate-500 uppercase">{item.name}</span>
                <span className="text-[10px] font-black text-slate-400 border-l border-slate-200 pl-2 ml-auto">{item.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}
