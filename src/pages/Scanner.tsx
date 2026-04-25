import React, { useState, useRef, useEffect } from 'react';
import { Camera as CameraIcon, RefreshCw, Zap, Trash2, ArrowRight, X, Sparkles, Upload } from 'lucide-react';
import { scanWaste } from '../lib/gemini';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, doc, updateDoc, increment } from 'firebase/firestore';
import { useAuth } from '../components/AuthProvider';
import { handleFirestoreError } from '../lib/error-handler';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from '../components/ui/Toaster';

interface ScanResult {
  wasteType: string;
  recyclability: 'Recyclable' | 'Organic' | 'E-Waste' | 'Hazardous' | 'Trash';
  disposalSteps: string;
  environmentalImpact: string;
  confidenceScore: number;
  co2SavedKg?: number;
  waterSavedLiters?: number;
}

const GUEST_SCAN_LIMIT = 3;

export function Scanner({ setPage }: { setPage?: (p: string) => void }) {
  const { user, stats, updateLocalStats } = useAuth();
  const [guestScans, setGuestScans] = useState(() => {
    return parseInt(localStorage.getItem('guestScans') || '0', 10);
  });
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [initializingCamera, setInitializingCamera] = useState(false);

  const startCamera = async (mode = facingMode) => {
    setPermissionDenied(false);
    setCameraError(null);
    setInitializingCamera(true);
    stopCamera();
    
    // Check if browser supports mediaDevices
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Browser does not support camera access.');
      return;
    }

    try {
      // TIERED CONSTRAINTS
      // Tier 1: Prefer requested mode + resolution
      const tier1 = { 
        video: { 
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      };

      // Tier 2: Prefer requested mode, no resolution
      const tier2 = { 
        video: { facingMode: { ideal: mode } } 
      };

      // Tier 3: Any video device
      const tier3 = { video: true };

      let s: MediaStream;
      
      try {
        console.log(`[Camera] Attempt 1 (Tier 1): ${mode}`);
        s = await navigator.mediaDevices.getUserMedia(tier1);
      } catch (e1) {
        console.warn('[Camera] Tier 1 failed:', e1);
        try {
          console.log(`[Camera] Attempt 2 (Tier 2): ${mode}`);
          s = await navigator.mediaDevices.getUserMedia(tier2);
        } catch (e2) {
          console.warn('[Camera] Tier 2 failed:', e2);
          console.log('[Camera] Attempt 3 (Tier 3): Any');
          s = await navigator.mediaDevices.getUserMedia(tier3);
        }
      }

      setStream(s);
      setCameraActive(true);
      setResult(null);
    } catch (err: any) {
      console.error('Final camera error:', err);
      
      const errorName = err.name || 'UnknownError';
      const errorMessage = err.message || '';
      
      const isPermissionError = 
        errorName === 'NotAllowedError' || 
        errorName === 'PermissionDeniedError' || 
        errorName === 'SecurityError' ||
        errorMessage.toLowerCase().includes('permission denied');

      if (isPermissionError) {
        setPermissionDenied(true);
        toast.error('Camera access was denied.');
      } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError' || errorMessage.includes('device not found')) {
        setCameraError('Camera hardware not found. Please ensure your camera is connected and enabled.');
      } else if (errorName === 'NotReadableError' || errorName === 'TrackStartError' || errorMessage.includes('could not start video source')) {
        setCameraError('Camera is already being used by another application. Please close other apps using the camera.');
      } else if (errorName === 'OverconstrainedError') {
        setCameraError('The requested camera settings are not supported by your device.');
        // Automatic fallback usually handles this but we show it if Tier 3 fails too
      } else if (errorName === 'AbortError') {
        setCameraError('Camera access was aborted by the system.');
      } else {
        setCameraError(`Camera Error: ${errorMessage || errorName}`);
        toast.error('Failed to access camera.');
      }
    } finally {
      setInitializingCamera(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setCameraActive(false);
  };

  const capture = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(videoRef.current, 0, 0);
    const data = canvas.toDataURL('image/jpeg');
    setCapturedImage(data);
    stopCamera();
    processImage(data);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = ev.target?.result as string;
      setCapturedImage(data);
      processImage(data);
    };
    reader.readAsDataURL(file);
  };

  const processImage = async (base64: string) => {
    if (!user && guestScans >= GUEST_SCAN_LIMIT) {
      toast.error('Scan limit reached. Please sign up to continue!');
      return;
    }

    setScanning(true);
    try {
      const aiResult = await scanWaste(base64);
      setResult(aiResult);
      
      if (user) {
        // Save to Firebase
        try {
          const scanRef = collection(db, 'users', user.uid, 'scans');
          await addDoc(scanRef, {
            ...aiResult,
            imageUrl: base64, // In real app, upload to storage first
            timestamp: serverTimestamp(),
          });

          // Update user stats
          const userRef = doc(db, 'users', user.uid);
          await updateDoc(userRef, {
            totalItemsScanned: increment(1),
            ecoScore: increment(aiResult.recyclability === 'Recyclable' ? 10 : 5),
            co2Saved: increment(aiResult.co2SavedKg || 0.5),
            waterSaved: increment(aiResult.waterSavedLiters || 2),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, 'write', `users/${user.uid}/scans`);
        }
      } else {
        // Increment and save guest scans
        const newCount = guestScans + 1;
        setGuestScans(newCount);
        localStorage.setItem('guestScans', newCount.toString());

        // Update stats via Provider for guest
        updateLocalStats({
          totalItemsScanned: stats.totalItemsScanned + 1,
          ecoScore: stats.ecoScore + (aiResult.recyclability === 'Recyclable' ? 10 : 5),
          co2Saved: stats.co2Saved + (aiResult.co2SavedKg || 0.5),
          waterSaved: stats.waterSaved + (aiResult.waterSavedLiters || 2),
        });

        // Save to local for guest (detailed history)
        const localHistory = JSON.parse(localStorage.getItem('scan_history') || '[]');
        localHistory.push({ ...aiResult, timestamp: new Date().toISOString() });
        localStorage.setItem('scan_history', JSON.stringify(localHistory.slice(-5)));
      }
      
      toast.success('Scan complete! Great job aiding the planet.');
    } catch (err) {
      console.error(err);
      toast.error('AI Processing failed. Try again.');
    } finally {
      setScanning(false);
    }
  };

  const toggleCamera = () => {
    const newMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(newMode);
    startCamera(newMode);
  };

  useEffect(() => {
    if (cameraActive && stream && videoRef.current) {
      const video = videoRef.current;
      video.srcObject = stream;
      
      // Ensure the video plays. Muted is often required for autoplay.
      const handleMetadata = async () => {
        try {
          await video.play();
          console.log('[Camera] Video playing successfully');
        } catch (playError) {
          console.error('[Camera] Play failed:', playError);
        }
      };

      video.onloadedmetadata = handleMetadata;
    }
  }, [cameraActive, stream]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const getRecyclabilityColor = (type: string) => {
    switch (type) {
      case 'Recyclable': return 'text-emerald-600 bg-emerald-50 border-emerald-100';
      case 'Organic': return 'text-orange-600 bg-orange-50 border-orange-100';
      case 'E-Waste': return 'text-blue-600 bg-blue-50 border-blue-100';
      case 'Hazardous': return 'text-red-600 bg-red-50 border-red-100';
      default: return 'text-slate-600 bg-slate-50 border-slate-100';
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {!user && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-50 border border-emerald-100 p-4 rounded-3xl flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
              <Zap size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700 uppercase tracking-wide">Guest Mode</p>
              <p className="text-sm text-slate-500">
                {guestScans >= GUEST_SCAN_LIMIT 
                  ? "Scan limit reached! Sign up for unlimited access." 
                  : `${GUEST_SCAN_LIMIT - guestScans} free scans remaining.`}
              </p>
            </div>
          </div>
          {guestScans >= GUEST_SCAN_LIMIT && (
            <button 
              onClick={() => setPage?.('auth')}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200"
            >
              Sign Up
            </button>
          )}
        </motion.div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-black text-slate-800">AI Scanner</h2>
        <button 
          onClick={() => startCamera()}
          className="text-emerald-600 font-bold flex items-center gap-2 hover:bg-emerald-50 px-4 py-2 rounded-xl transition-colors"
        >
          <RefreshCw size={20} />
          <span>Reset</span>
        </button>
      </div>

      <div className="relative aspect-[4/3] bg-slate-900 rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-white">
        {initializingCamera && (
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4 text-white z-20 bg-slate-900">
            <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-emerald-400 font-bold animate-pulse">Waking up camera...</p>
          </div>
        )}

        {!cameraActive && !capturedImage && !initializingCamera && (
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-6 text-white p-8">
            <div className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center animate-pulse">
              <CameraIcon size={48} className={(permissionDenied || cameraError) ? "text-red-400" : "text-emerald-400"} />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-xl font-bold text-white">
                {permissionDenied ? "Camera Access Blocked" : cameraError ? "Camera Error" : "Ready to Scan?"}
              </h3>
              {permissionDenied && (
                <div className="space-y-4">
                  <p className="text-red-300 text-xs max-w-[280px] mx-auto leading-relaxed">
                    Camera access is disabled. To fix this:
                  </p>
                  <ul className="text-slate-400 text-[11px] text-left space-y-2 list-disc pl-4 max-w-[260px] mx-auto bg-slate-800/50 p-4 rounded-xl border border-white/5">
                    <li>Click the <strong>camera icon</strong> or <strong>lock icon</strong> in your browser's address bar.</li>
                    <li>Change permission to <strong>"Allow"</strong>.</li>
                    <li>Reload this page.</li>
                  </ul>
                </div>
              )}
              {cameraError && !permissionDenied && (
                <div className="space-y-4">
                  <p className="text-red-300 text-sm font-medium">{cameraError}</p>
                  <p className="text-slate-400 text-xs max-w-[240px] mx-auto">
                    Please check your hardware connections or try uploading an image from your gallery instead.
                  </p>
                </div>
              )}
              {!permissionDenied && !cameraError && (
                <p className="text-slate-400 text-sm max-w-[240px]">
                  {guestScans >= GUEST_SCAN_LIMIT 
                    ? "You've reached the guest limit. Sign up to save your progress and keep scanning!"
                    : "Point your camera at any waste item for instant AI disposal guidance."}
                </p>
              )}
            </div>
            <div className="flex gap-4">
              <button 
                onClick={() => {
                  if (!user && guestScans >= GUEST_SCAN_LIMIT) {
                    toast.info('Please sign up to continue!');
                    return;
                  }
                  startCamera();
                }}
                disabled={!user && guestScans >= GUEST_SCAN_LIMIT}
                className={`btn-primary ${(permissionDenied || cameraError || (!user && guestScans >= GUEST_SCAN_LIMIT)) ? 'bg-red-600 hover:bg-red-700 shadow-red-900/20' : ''} ${(!user && guestScans >= GUEST_SCAN_LIMIT) ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {(!user && guestScans >= GUEST_SCAN_LIMIT) ? "Limit Reached" : (permissionDenied || cameraError) ? "Try Again" : "Start Camera"}
              </button>
              <label 
                className={`btn-secondary transition-all cursor-pointer flex items-center gap-2 ${(!user && guestScans >= GUEST_SCAN_LIMIT) ? 'opacity-50 cursor-not-allowed' : ''}`}
                style={!user && guestScans >= GUEST_SCAN_LIMIT ? { pointerEvents: 'none' } : {}}
              >
                <Upload size={20} />
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleFileUpload} 
                  disabled={!user && guestScans >= GUEST_SCAN_LIMIT}
                />
                Upload
              </label>
            </div>
          </div>
        )}

        {(cameraActive || capturedImage) && (
          <div className="absolute inset-0 z-0">
             {cameraActive && <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />}
             {capturedImage && <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />}
             
             {/* Viewfinder Corners */}
             <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none"></div>
             <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-48 h-48 border-2 border-emerald-400/50 rounded-2xl relative">
                  <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-emerald-400 -translate-x-1 -translate-y-1"></div>
                  <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-emerald-400 translate-x-1 -translate-y-1"></div>
                  <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-emerald-400 -translate-x-1 translate-y-1"></div>
                  <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-emerald-400 translate-x-1 translate-y-1"></div>
                </div>
             </div>

             <div className="absolute top-6 left-6">
                <div className="px-3 py-1 bg-black/40 backdrop-blur-md rounded-full border border-white/20 flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                   <span className="text-[10px] text-white font-bold uppercase tracking-widest">Live Viewfinder</span>
                </div>
             </div>
          </div>
        )}

        {/* Scanning Overlay */}
        <AnimatePresence>
          {scanning && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-emerald-900/40 backdrop-blur-sm flex items-center justify-center z-10"
            >
              <div className="text-center space-y-4">
                <div className="relative">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    className="w-20 h-20 border-4 border-emerald-400 border-t-transparent rounded-full"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Sparkles className="text-emerald-400" size={32} />
                  </div>
                </div>
                <div className="text-emerald-50 font-black text-xl tracking-widest uppercase">Analyzing...</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {cameraActive && !scanning && (
          <div className="absolute bottom-8 inset-x-0 flex justify-center items-center gap-6">
            <button 
              onClick={toggleCamera}
              className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full border border-white/20 flex items-center justify-center text-white active:scale-95 transition-all hover:bg-white/30"
              title="Switch Camera"
            >
              <RefreshCw size={20} />
            </button>
            
            <button 
              onClick={capture}
              className="w-16 h-16 bg-white rounded-full border-4 border-emerald-500 shadow-2xl flex items-center justify-center group active:scale-95 transition-transform"
            >
              <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center text-white">
                <CameraIcon size={24} />
              </div>
            </button>
            
            <div className="w-12 h-12" /> {/* Spacer for symmetry */}
          </div>
        )}
      </div>

      {/* Result UI */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel p-8 translate-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">{result.wasteType}</h2>
                <div className="flex items-center gap-2 mt-1">
                 <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${getRecyclabilityColor(result.recyclability)}`}>
                   {result.recyclability}
                 </span>
                 <span className="text-[11px] text-slate-400 font-medium italic">{(result.confidenceScore * 100).toFixed(1)}% Confidence</span>
                </div>
              </div>
              <div className="text-right">
                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Reward</p>
                 <p className="text-emerald-600 font-black text-2xl leading-none">+{result.recyclability === 'Recyclable' ? 15 : 5} pts</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-100">
               <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">Disposal Plan</h4>
                  <div className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100 whitespace-pre-line">
                    {result.disposalSteps}
                  </div>
               </div>
               <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">Impact Estimates</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100/50">
                       <p className="text-[10px] font-bold text-emerald-600 uppercase mb-1">CO₂ Offset</p>
                       <p className="text-xl font-black text-emerald-800">{result.co2SavedKg || 0.5}kg</p>
                    </div>
                    <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100/50">
                       <p className="text-[10px] font-bold text-blue-600 uppercase mb-1">Water Saved</p>
                       <p className="text-xl font-black text-blue-800">{result.waterSavedLiters || 2}L</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      setResult(null);
                      setCapturedImage(null);
                      startCamera();
                    }}
                    className="w-full btn-primary"
                  >
                    Scan Another Item
                  </button>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
