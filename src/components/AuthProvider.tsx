import React, { useState, useEffect } from 'react';
import { auth, db } from '../lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot, setDoc, serverTimestamp, getDocFromServer } from 'firebase/firestore';
import { handleFirestoreError } from '../lib/error-handler';

export interface UserStats {
  ecoScore: number;
  totalItemsScanned: number;
  co2Saved: number;
  waterSaved: number;
  badges: string[];
  location?: string;
}

interface AuthContextType {
  user: User | null;
  stats: UserStats;
  loading: boolean;
  refreshStats: () => void;
  updateLocalStats: (newStats: Partial<UserStats>) => void;
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export const BADGE_DEFINITIONS = [
  { id: 'first_scan', label: 'First Scan', icon: '🌱', desc: 'Completed your very first waste scan.' },
  { id: 'recycling_rookie', label: 'Recycling Rookie', icon: '♻️', desc: 'Enthusiastically scanned 10 items.' },
  { id: 'eco_warrior', label: 'Eco Warrior', icon: '🛡️', desc: 'Reached a massive 500 Eco Score.' },
  { id: 'waste_reducer', label: 'Waste Reducer', icon: '📉', desc: 'Offset over 50kg of CO2 emissions.' },
  { id: 'consistent_scanner', label: 'Consistent Scanner', icon: '🔥', desc: 'Scanned 50 items for the planet.' },
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<UserStats>({
    ecoScore: 0,
    totalItemsScanned: 0,
    co2Saved: 0,
    waterSaved: 0,
    badges: [],
    location: ''
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initial connection test
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'system', 'connection'));
        console.log("EcoScan: Database Handshake Successful.");
      } catch (err: any) {
        if (!err.message?.includes('insufficient permissions')) {
          console.warn("Database Connection Warning:", err.message);
        }
      }
    };
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Sync stats from Firestore
        const userRef = doc(db, 'users', currentUser.uid);
        const unsubStats = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            const currentStats: UserStats = {
              ecoScore: data.ecoScore || 0,
              totalItemsScanned: data.totalItemsScanned || 0,
              co2Saved: data.co2Saved || 0,
              waterSaved: data.waterSaved || 0,
              badges: data.badges || [],
              location: data.location || ''
            };
            
            // Check for new badges
            const newBadges: string[] = [...currentStats.badges];
            if (currentStats.totalItemsScanned >= 1 && !newBadges.includes('first_scan')) newBadges.push('first_scan');
            if (currentStats.totalItemsScanned >= 10 && !newBadges.includes('recycling_rookie')) newBadges.push('recycling_rookie');
            if (currentStats.ecoScore >= 500 && !newBadges.includes('eco_warrior')) newBadges.push('eco_warrior');
            if (currentStats.co2Saved >= 50 && !newBadges.includes('waste_reducer')) newBadges.push('waste_reducer');
            if (currentStats.totalItemsScanned >= 50 && !newBadges.includes('consistent_scanner')) newBadges.push('consistent_scanner');
            
            if (newBadges.length > currentStats.badges.length) {
              setDoc(userRef, { badges: newBadges }, { merge: true })
                .catch(err => handleFirestoreError(err, 'update', `users/${currentUser.uid}`));
            }

            setStats({ ...currentStats, badges: newBadges });
          } else {
            // Initialize user in DB
            const initialData = {
              uid: currentUser.uid,
              displayName: currentUser.displayName,
              photoURL: currentUser.photoURL,
              email: currentUser.email,
              ecoScore: 0,
              totalItemsScanned: 0,
              co2Saved: 0,
              waterSaved: 0,
              badges: [],
              updatedAt: serverTimestamp()
            };
            setDoc(userRef, initialData)
              .catch(err => handleFirestoreError(err, 'create', `users/${currentUser.uid}`));
            
            setStats({
              ecoScore: 0,
              totalItemsScanned: 0,
              co2Saved: 0,
              waterSaved: 0,
              badges: []
            });
          }
        }, (error) => {
          if (currentUser) {
            handleFirestoreError(error, 'get', `users/${currentUser.uid}`);
          }
        });
        setLoading(false);
        return () => unsubStats();
      } else {
        // Load from localStorage for guest
        const localStats = localStorage.getItem('eco_stats');
        if (localStats) setStats(JSON.parse(localStats));
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const refreshStats = () => {
    // Logic to update stats physically if needed
  };

  const updateLocalStats = (newStats: Partial<UserStats>) => {
    if (!user) {
      setStats(prev => {
        const updated = { ...prev, ...newStats };
        localStorage.setItem('eco_stats', JSON.stringify(updated));
        return updated;
      });
    }
  };

  return (
    <AuthContext.Provider value={{ user, stats, loading, refreshStats, updateLocalStats }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
