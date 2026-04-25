import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, orderBy, limit, getDocs, where, doc, setDoc } from 'firebase/firestore';
import { Trophy, Medal, Globe, Users, MapPin, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../components/AuthProvider';
import { handleFirestoreError } from '../lib/error-handler';

interface LeaderboardUser {
  uid: string;
  displayName: string;
  photoURL: string;
  ecoScore: number;
  location?: string;
}

export function Leaderboard() {
  const { user, stats } = useAuth();
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'global' | 'local' | 'friends'>('global');
  const [ranking, setRanking] = useState<LeaderboardUser[]>([]);

  useEffect(() => {
    const fetchRankings = async () => {
      setLoading(true);
      try {
        let q = query(
          collection(db, 'users'),
          orderBy('ecoScore', 'desc'),
          limit(20)
        );

        if (filter === 'local' && stats.location) {
          q = query(
            collection(db, 'users'),
            where('location', '==', stats.location),
            orderBy('ecoScore', 'desc'),
            limit(20)
          );
        }

        const snapshot = await getDocs(q);
        const users = snapshot.docs.map(doc => ({
          uid: doc.id,
          ...doc.data()
        } as LeaderboardUser));
        setRanking(users);
      } catch (err) {
        handleFirestoreError(err, 'list', 'users');
      } finally {
        setLoading(false);
      }
    };

    fetchRankings();
  }, [filter, stats.location]);

  const updateLocation = async () => {
    if (!user) return;
    const loc = prompt('Enter your region/city (e.g., California, Tokyo):');
    if (loc) {
      try {
        await setDoc(doc(db, 'users', user.uid), { location: loc }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, 'update', `users/${user.uid}`);
      }
    }
  };

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800">Leaderboard</h2>
          <p className="text-slate-500 font-medium">Rankings of the top Eco-Warriors {filter === 'local' ? `in ${stats.location || 'your area'}` : 'worldwide'}.</p>
        </div>
        {filter === 'local' && !stats.location && (
          <button 
            onClick={updateLocation}
            className="bg-emerald-100 text-emerald-700 px-4 py-2 rounded-xl text-xs font-bold hover:bg-emerald-200 transition-colors"
          >
            Set My Region
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex bg-slate-200/50 p-1 rounded-full w-fit border border-slate-100">
        {[
          { id: 'global', icon: Globe, label: 'Global' },
          { id: 'local', icon: MapPin, label: 'Local' },
          { id: 'friends', icon: Users, label: 'Friends' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setFilter(item.id as any)}
            className={`px-6 py-2 text-xs font-bold rounded-full transition-all flex items-center gap-2 ${
              filter === item.id 
              ? 'bg-white text-emerald-600 shadow-sm' 
              : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <item.icon size={14} />
            {item.label}
          </button>
        ))}
      </div>

      {/* Podium (Top 3) */}
      {!loading && ranking.length >= 3 && (
        <div className="flex items-end justify-center gap-4 md:gap-12 pt-10 pb-8">
          {/* Rank 2 */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-full border-4 border-slate-300 shadow-xl overflow-hidden">
                <img src={ranking[1].photoURL || `https://picsum.photos/seed/${ranking[1].uid}/100`} alt="" className="w-full h-full object-cover" />
              </div>
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-slate-300 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-black">2</div>
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-800 line-clamp-1">{ranking[1].displayName || 'Anonymous'}</p>
              <p className="text-xs font-black text-emerald-600">{ranking[1].ecoScore} pts</p>
            </div>
          </div>

          {/* Rank 1 */}
          <div className="flex flex-col items-center gap-4 -translate-y-8">
            <div className="relative">
              <div className="absolute -top-10 left-1/2 -translate-x-1/2 text-yellow-400">
                <Trophy size={40} className="drop-shadow-lg" />
              </div>
              <div className="w-20 h-20 md:w-28 md:h-28 rounded-full border-4 border-yellow-400 shadow-2xl overflow-hidden scale-110">
                <img src={ranking[0].photoURL || `https://picsum.photos/seed/${ranking[0].uid}/100`} alt="" className="w-full h-full object-cover" />
              </div>
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-yellow-400 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-black shadow-lg">1</div>
            </div>
            <div className="text-center mt-2">
              <p className="text-lg font-black text-slate-800 line-clamp-1">{ranking[0].displayName || 'Anonymous'}</p>
              <p className="text-sm font-black text-emerald-600">{ranking[0].ecoScore} pts</p>
            </div>
          </div>

          {/* Rank 3 */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-full border-4 border-amber-600 shadow-xl overflow-hidden">
                <img src={ranking[2].photoURL || `https://picsum.photos/seed/${ranking[2].uid}/100`} alt="" className="w-full h-full object-cover" />
              </div>
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-amber-600 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-black">3</div>
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-800 line-clamp-1">{ranking[2].displayName || 'Anonymous'}</p>
              <p className="text-xs font-black text-emerald-600">{ranking[2].ecoScore} pts</p>
            </div>
          </div>
        </div>
      )}

      {/* List */}
      <div className="glass-panel overflow-hidden border border-white">
        {loading ? (
          <div className="p-12 text-center text-slate-400 font-bold uppercase tracking-widest animate-pulse">Calculating Ranks...</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {ranking.map((rUser, i) => (
              <motion.div 
                key={rUser.uid}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`flex items-center gap-4 p-4 hover:bg-slate-50 transition-colors ${user?.uid === rUser.uid ? 'bg-emerald-50/50' : ''}`}
              >
                <div className="w-8 text-center text-[10px] font-black text-slate-400">
                  {i + 1}
                </div>
                <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0 bg-slate-200 border border-white">
                  <img 
                    src={rUser.photoURL || `https://picsum.photos/seed/${rUser.uid}/100`} 
                    alt="" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-800">{rUser.displayName || 'Anonymous'}</p>
                    {user?.uid === rUser.uid && <span className="text-[8px] bg-emerald-600 text-white px-1.5 py-0.5 rounded uppercase font-black">You</span>}
                    {i < 3 && <Medal className={`w-4 h-4 ${i === 0 ? 'text-yellow-400' : i === 1 ? 'text-slate-400' : 'text-amber-600'}`} />}
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-[10px] text-slate-400 font-medium">{rUser.location || 'Global Eco Citizen'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-emerald-600">{rUser.ecoScore.toLocaleString()}</p>
                  <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest">PTS</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-emerald-600 rounded-[32px] p-6 text-white text-center">
         <p className="text-xs font-bold uppercase tracking-widest text-emerald-200 mb-2">My Current Standing</p>
         <div className="flex items-center justify-around">
            <div>
               <p className="text-2xl font-black">{ranking.findIndex(r => r.uid === user?.uid) + 1 || '--'}</p>
               <p className="text-[10px] font-bold text-emerald-100 uppercase">Rank</p>
            </div>
            <div className="w-px h-8 bg-emerald-500" />
            <div>
               <p className="text-2xl font-black">{user ? (ranking.find(r => r.uid === user?.uid)?.ecoScore || '--') : '--'}</p>
               <p className="text-[10px] font-bold text-emerald-100 uppercase">Score</p>
            </div>
         </div>
      </div>
    </div>
  );
}
