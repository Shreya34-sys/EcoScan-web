import React from 'react';
import { Camera, ShieldCheck, Zap, Globe, Sparkles, MessageCircle } from 'lucide-react';
import { useAuth } from '../components/AuthProvider';
import { loginWithGoogle } from '../lib/firebase';
import { motion } from 'motion/react';

export function Home({ onStartScan }: { onStartScan: () => void }) {
  const { user } = useAuth();
  
  return (
    <div className="space-y-12 py-4">
      {/* Hero Section */}
      <section className="text-center space-y-6 pt-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest border border-emerald-100"
        >
          <Sparkles size={14} />
          <span>Powered by Gemini 3.1 Pro AI</span>
        </motion.div>
        
        <h1 className="text-5xl md:text-6xl font-black tracking-tight text-slate-800 leading-tight">
          Smarter Waste. <br />
          <span className="text-emerald-600">Pure Impact.</span>
        </h1>
        
        <p className="text-slate-500 text-base md:text-lg max-w-xl mx-auto leading-relaxed font-medium">
          The cleanest way to manage your footprint. AI-powered scanning for instant disposal guidance and environmental tracking.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
          <button 
            onClick={onStartScan}
            className="btn-primary flex items-center justify-center gap-2"
          >
            <Camera size={20} />
            <span>Scan Now</span>
          </button>
          
          {!user && (
            <button 
              onClick={() => {
                onStartScan(); // handleStartScan in App.tsx already checks user and redirects to auth
              }}
              className="btn-secondary"
            >
              Start Journey
            </button>
          )}
        </div>
      </section>

      {/* Benefits Grid - Using glass-panel style */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { icon: Zap, color: 'text-emerald-600 bg-emerald-100', title: 'Instant Recognition', desc: 'Identifies any material type from a single photo with 98% accuracy.' },
          { icon: Globe, color: 'text-blue-600 bg-blue-100', title: 'Eco Insights', desc: 'Real-time calculation of CO2 and water saved per item recycled.' },
          { icon: MessageCircle, color: 'text-purple-600 bg-purple-100', title: 'AI Advisor', desc: 'Ask complex disposal questions to your friendly EcoBot assistant.' },
          { icon: ShieldCheck, color: 'text-orange-600 bg-orange-100', title: 'Smart Locations', desc: 'Find verified disposal and recycling hubs in your local area.' }
        ].map((benefit, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-panel p-6 space-y-4"
          >
            <div className={`w-12 h-12 ${benefit.color} rounded-2xl flex items-center justify-center`}>
              <benefit.icon size={24} />
            </div>
            <h3 className="text-lg font-bold text-slate-800">{benefit.title}</h3>
            <p className="text-sm text-slate-500 leading-relaxed">{benefit.desc}</p>
          </motion.div>
        ))}
      </section>

      {/* Global Impact Summary */}
      <section className="bg-emerald-600 rounded-[32px] p-10 text-white relative overflow-hidden shadow-xl">
        <div className="absolute right-0 bottom-0 opacity-10">
          <svg className="w-64 h-64 translate-x-1/4 translate-y-1/4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"></path></svg>
        </div>
        
        <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-8 text-center uppercase tracking-widest text-[10px] font-bold">
          <div className="space-y-1">
            <div className="text-3xl font-black lowercase tracking-tighter">4.2t</div>
            <div className="text-emerald-200">Waste Reduced</div>
          </div>
          <div className="space-y-1">
            <div className="text-3xl font-black lowercase tracking-tighter">12.4k</div>
            <div className="text-emerald-200">Global Users</div>
          </div>
          <div className="space-y-1">
            <div className="text-3xl font-black lowercase tracking-tighter">#452</div>
            <div className="text-emerald-200">Global Rank</div>
          </div>
          <div className="space-y-1">
            <div className="text-3xl font-black lowercase tracking-tighter">98%</div>
            <div className="text-emerald-200">Accuracy</div>
          </div>
        </div>
      </section>
    </div>
  );
}
