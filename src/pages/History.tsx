import React, { useState, useEffect } from 'react';
import { useAuth } from '../components/AuthProvider';
import { db } from '../lib/firebase';
import { collection, query, orderBy, limit, onSnapshot, deleteDoc, doc, getDocs, writeBatch } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { handleFirestoreError } from '../lib/error-handler';
import { Calendar, Tag, Info, Trash2, ArrowLeft, Recycle, Leaf, Droplets, Wind, Trash } from 'lucide-react';

interface ScanRecord {
  id: string;
  wasteType: string;
  recyclability: string;
  disposalSteps: string;
  timestamp: any;
  co2SavedKg?: number;
  waterSavedLiters?: number;
  imageUrl?: string;
}

export function History({ onBack }: { onBack: () => void }) {
  const { user } = useAuth();
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedScan, setSelectedScan] = useState<ScanRecord | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'users', user.uid, 'scans'),
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as ScanRecord));
      setScans(data);
      setLoading(false);
    }, (error) => {
      if (user) {
        handleFirestoreError(error, 'list', `users/${user.uid}/scans`);
      }
    });

    return () => unsubscribe();
  }, [user]);

  const getBadgeColor = (type: string) => {
    switch (type) {
      case 'Recyclable': return 'bg-emerald-100 text-emerald-700';
      case 'Organic': return 'bg-orange-100 text-orange-700';
      case 'E-Waste': return 'bg-blue-100 text-blue-700';
      case 'Hazardous': return 'bg-red-100 text-red-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const deleteScan = async (scanId: string) => {
    if (!user || !confirm('Are you sure you want to delete this eco-log?')) return;
    
    setDeleting(scanId);
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'scans', scanId));
      if (selectedScan?.id === scanId) setSelectedScan(null);
    } catch (error) {
      handleFirestoreError(error, 'delete', `users/${user.uid}/scans/${scanId}`);
    } finally {
      setDeleting(null);
    }
  };

  const clearAllHistory = async () => {
    if (!user || scans.length === 0 || !confirm('Are you sure you want to clear your entire scan history? This action cannot be undone.')) return;
    
    setLoading(true);
    try {
      const q = query(collection(db, 'users', user.uid, 'scans'));
      const snapshot = await getDocs(q);
      const batch = writeBatch(db);
      
      snapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      setScans([]);
    } catch (error) {
      handleFirestoreError(error, 'delete', `users/${user.uid}/scans`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
          <ArrowLeft size={24} className="text-slate-600" />
        </button>
        <div className="flex-1">
          <h2 className="text-3xl font-black text-slate-800">Scan History</h2>
          <p className="text-slate-500 font-medium tracking-tight">Tracking your environmental footprint record.</p>
        </div>
        {!loading && scans.length > 0 && (
          <button 
            onClick={clearAllHistory}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl text-xs font-black hover:bg-red-100 transition-all active:scale-95 border border-red-100/50"
          >
            <Trash2 size={16} />
            <span>Clear All</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-20 text-center animate-pulse">
          <Recycle size={48} className="mx-auto text-emerald-200 mb-4 animate-spin-slow" />
          <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Retrieving Eco-Logs...</p>
        </div>
      ) : scans.length === 0 ? (
        <div className="glass-panel p-12 text-center space-y-4">
           <Leaf size={48} className="mx-auto text-slate-200" />
           <p className="text-slate-500 font-bold">No scans found yet.</p>
           <p className="text-xs text-slate-400 max-w-xs mx-auto text-center leading-relaxed font-medium italic">"The best time to start was yesterday. The second best time is now."</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {scans.map((scan, i) => (
            <motion.div
              key={scan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => setSelectedScan(scan)}
              className="glass-card p-5 group cursor-pointer hover:bg-white transition-all border border-transparent hover:border-emerald-100 relative"
            >
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  deleteScan(scan.id);
                }}
                disabled={deleting === scan.id}
                className="absolute top-4 right-4 p-2 bg-red-50 text-red-500 rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-red-100 active:scale-90 z-10"
                title="Delete scan"
              >
                <Trash2 size={14} className={deleting === scan.id ? 'animate-pulse' : ''} />
              </button>
              <div className="flex gap-4">
                <div className="w-20 h-20 bg-slate-100 rounded-2xl overflow-hidden border border-slate-50 flex-shrink-0">
                  <img 
                    src={scan.imageUrl || `https://picsum.photos/seed/${scan.id}/200`} 
                    alt={scan.wasteType} 
                    className="w-full h-full object-cover grayscale-0 group-hover:scale-110 transition-transform duration-500" 
                  />
                </div>
                <div className="flex-1 min-w-0">
                   <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-slate-800 truncate">{scan.wasteType}</h4>
                      <span className="text-[10px] text-slate-400 font-black shrink-0">
                        {scan.timestamp?.toDate ? scan.timestamp.toDate().toLocaleDateString() : 'Recent'}
                      </span>
                   </div>
                   <div className={`mt-1 inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${getBadgeColor(scan.recyclability)}`}>
                      {scan.recyclability}
                   </div>
                   <div className="flex items-center gap-3 mt-3 text-slate-400">
                      <div className="flex items-center gap-1">
                        <Wind size={10} className="text-blue-500" />
                        <span className="text-[10px] font-bold">{scan.co2SavedKg || 0.5}kg</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Droplets size={10} className="text-emerald-500" />
                        <span className="text-[10px] font-bold">{scan.waterSavedLiters || 2}L</span>
                      </div>
                   </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Details Modal */}
      <AnimatePresence>
        {selectedScan && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setSelectedScan(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="glass-panel w-full max-w-lg overflow-hidden border-4 border-white shadow-2xl relative z-10"
            >
              <div className="h-48 bg-slate-100 relative">
                <img src={selectedScan.imageUrl} alt="" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-6 left-6 text-white">
                   <h3 className="text-2xl font-black">{selectedScan.wasteType}</h3>
                   <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Logged on {selectedScan.timestamp?.toDate().toLocaleDateString()}</p>
                </div>
              </div>
              <div className="p-8 space-y-6">
                 <div>
                    <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Detailed Disposal Plan</h5>
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-sm text-slate-600 leading-relaxed max-h-40 overflow-y-auto custom-scrollbar">
                       {selectedScan.disposalSteps}
                    </div>
                 </div>
                 <div className="flex gap-3">
                    <button 
                      onClick={() => deleteScan(selectedScan.id)}
                      disabled={deleting === selectedScan.id}
                      className="flex-1 py-4 bg-red-50 text-red-600 rounded-2xl font-bold hover:bg-red-100 transition-all active:scale-95 flex items-center justify-center gap-2 text-sm"
                    >
                      <Trash2 size={16} />
                      {deleting === selectedScan.id ? '...' : 'Delete'}
                    </button>
                    <button 
                      onClick={() => setSelectedScan(null)}
                      className="flex-[2] btn-primary"
                    >
                      Close
                    </button>
                 </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
