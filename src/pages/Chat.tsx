import React, { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, User, Bot, Image as ImageIcon, Trash2, ArrowLeft, Upload, Cloud, X } from 'lucide-react';
import { useAuth } from '../components/AuthProvider';
import { chatWithEcoBot } from '../lib/gemini';
import { db } from '../lib/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, limit } from 'firebase/firestore';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { handleFirestoreError } from '../lib/error-handler';
import { toast } from '../components/ui/Toaster';

interface Message {
  id?: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp?: any;
}

export function Chat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const GOOGLE_CLIENT_ID = (import.meta as any).env.VITE_GOOGLE_CLIENT_ID;
  const GOOGLE_API_KEY = (import.meta as any).env.VITE_GOOGLE_API_KEY;

  useEffect(() => {
    if (!user) {
      setMessages([
        { role: 'assistant', text: "Hello! I'm EcoBot. I can help you with recycling tips, sustainability facts, and disposal advice. Ask me anything!" }
      ]);
      return;
    }

    const q = query(
      collection(db, 'users', user.uid, 'chatHistory'),
      orderBy('timestamp', 'asc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
      if (msgs.length === 0) {
        setMessages([
          { role: 'assistant', text: `Hi ${user.displayName?.split(' ')[0]}! I'm your personal EcoBot. How can I assist your sustainability journey today?` }
        ]);
      } else {
        setMessages(msgs);
      }
    }, (error) => {
      if (user) {
        handleFirestoreError(error, 'list', `users/${user.uid}/chatHistory`);
      }
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if ((!input.trim() && !selectedImage) || loading) return;

    const userMsg = input.trim();
    const currentImage = selectedImage;
    setInput('');
    setSelectedImage(null);
    setLoading(true);

    try {
      if (user) {
        await addDoc(collection(db, 'users', user.uid, 'chatHistory'), {
          role: 'user',
          text: userMsg || (currentImage ? "[Image Attached]" : ""),
          image: currentImage, // Storing base64 (caution: large images)
          timestamp: serverTimestamp()
        });
      } else {
        setMessages(prev => [...prev, { role: 'user', text: userMsg || "[Image]", image: currentImage }]);
      }

      // Gemini requires specific history format
      const history = messages.map(m => {
        const parts: any[] = [{ text: m.text }];
        if ((m as any).image) {
          parts.push({
            inlineData: {
              mimeType: "image/jpeg",
              data: (m as any).image.split(",")[1] || (m as any).image
            }
          });
        }
        return {
          role: m.role === 'user' ? 'user' : 'model',
          parts
        };
      });

      const aiResponse = await chatWithEcoBot(history, userMsg || "Analyze this image for sustainability advice.", currentImage || undefined);

      if (user) {
        await addDoc(collection(db, 'users', user.uid, 'chatHistory'), {
          role: 'assistant',
          text: aiResponse,
          timestamp: serverTimestamp()
        });
      } else {
        setMessages(prev => [...prev, { role: 'assistant', text: aiResponse }]);
      }
    } catch (err) {
      toast.error('EcoBot is taking a break. Try again later.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLocalUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrivePicker = () => {
    if (!GOOGLE_CLIENT_ID || !GOOGLE_API_KEY) {
      toast.error("Google Drive integration not configured.");
      return;
    }

    const loadPicker = () => {
      const gapi = (window as any).gapi;
      const google = (window as any).google;

      const onPickerApiLoad = () => {
        const tokenClient = google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: 'https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/drive.file',
          callback: async (response: any) => {
            if (response.error !== undefined) {
              console.error(response);
              return;
            }
            createPicker(response.access_token);
          },
        });
        tokenClient.requestAccessToken();
      };

      const createPicker = (accessToken: string) => {
        const view = new google.picker.DocsView(google.picker.ViewId.DOCS_IMAGES);
        const picker = new google.picker.PickerBuilder()
          .addView(view)
          .setOAuthToken(accessToken)
          .setDeveloperKey(GOOGLE_API_KEY)
          .setCallback(async (data: any) => {
            if (data[google.picker.Response.ACTION] === google.picker.Action.PICKED) {
              const file = data[google.picker.Response.DOCUMENTS][0];
              const fileId = file[google.picker.Document.ID];
              
              // Fetch file content (base64) from Drive API
              try {
                const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
                  headers: { Authorization: `Bearer ${accessToken}` }
                });
                const blob = await res.blob();
                const reader = new FileReader();
                reader.onloadend = () => {
                  setSelectedImage(reader.result as string);
                };
                reader.readAsDataURL(blob);
              } catch (err) {
                console.error("Error fetching drive file:", err);
                toast.error("Failed to load file from Drive.");
              }
            }
          })
          .build();
        picker.setVisible(true);
      };

      gapi.load('picker', onPickerApiLoad);
    };

    if (!(window as any).gapi || !(window as any).google) {
      toast.error("Drive scripts not loaded. Refresh and try again.");
      return;
    }
    loadPicker();
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-8 h-[calc(100vh-12rem)]">
      {/* Sidebar Info */}
      <div className="hidden md:block md:col-span-3 space-y-6">
         <div className="glass-panel p-5 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">EcoBot Assistant</h3>
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100/50">
               <p className="text-[11px] font-medium text-emerald-800 leading-relaxed italic">
                 "I'm here to help you navigate your sustainability journey. Ask me about recycling, compost, or smart disposal!"
               </p>
            </div>
            <div className="space-y-2">
               {['Rinsing PET bottles', 'Battery disposal', 'Compost basics'].map(tip => (
                 <button 
                  key={tip} 
                  onClick={() => setInput(tip)} 
                  className="w-full text-left p-3 text-[11px] font-bold text-slate-500 bg-white rounded-xl border border-slate-100 hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200 transition-all"
                >
                   {tip}
                 </button>
               ))}
            </div>
         </div>
         <div className="glass-panel p-5 bg-emerald-600 text-white relative overflow-hidden">
            <div className="relative z-10">
               <h4 className="text-[10px] font-bold uppercase tracking-widest text-emerald-200 mb-1">Knowledge Base</h4>
               <p className="text-xs font-bold font-mono tracking-tighter">12,402 MATERIALS LOADED</p>
            </div>
            <div className="absolute right-0 bottom-0 opacity-20">
               <Sparkles size={48} className="translate-x-1/4 translate-y-1/4" />
            </div>
         </div>
      </div>

      {/* Chat Area */}
      <div className="md:col-span-9 glass-panel flex flex-col overflow-hidden shadow-2xl relative bg-white/30 border-4 border-white">
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-slate-50/50 backdrop-blur-sm">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-emerald-500">
                <Bot size={40} />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-500">Starting a new Eco-Log</p>
                <p className="text-xs">Ask anything about sustainability.</p>
              </div>
            </div>
          )}
          
          {messages.map((m, idx) => (
            <motion.div
              key={m.id || idx}
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} items-start gap-4`}
            >
              {m.role === 'assistant' && (
                <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-lg shadow-emerald-200">
                  AI
                </div>
              )}
              <div className="flex flex-col gap-2 max-w-[80%]">
                {(m as any).image && (
                  <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm max-w-sm">
                    <img src={(m as any).image} alt="Chat attachment" className="w-full h-auto object-cover" />
                  </div>
                )}
                <div className={`p-4 rounded-3xl ${
                  m.role === 'user' 
                  ? 'bg-white text-slate-800 rounded-tr-none shadow-md shadow-slate-100 border border-slate-100' 
                  : 'bg-emerald-50 text-emerald-900 rounded-tl-none border border-emerald-100 shadow-sm'
                }`}>
                  <div className="text-[13px] leading-relaxed markdown-content prose prose-sm prose-emerald max-w-none">
                    <ReactMarkdown>{m.text}</ReactMarkdown>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
          {loading && (
            <div className="flex justify-start items-start gap-3 animate-pulse">
              <div className="w-8 h-8 rounded-full bg-slate-200 shrink-0" />
              <div className="bg-slate-100 p-4 rounded-3xl rounded-tl-none w-32 h-10" />
            </div>
          )}
          <div ref={scrollRef} />
        </div>

        <div className="p-6 bg-white/60 backdrop-blur-xl border-t border-slate-200/50 space-y-4">
          <AnimatePresence>
            {selectedImage && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="relative inline-block"
              >
                <img src={selectedImage} alt="Selected" className="w-20 h-20 object-cover rounded-xl border-2 border-emerald-500 shadow-md" />
                <button 
                  onClick={() => setSelectedImage(null)}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-red-600 transition-colors"
                >
                  <X size={14} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <input 
                type="file" 
                hidden 
                ref={fileInputRef} 
                accept="image/*" 
                capture="environment"
                onChange={handleLocalUpload} 
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-all border border-slate-200"
                title="Upload from device"
              >
                <Upload size={18} />
              </button>
              <button
                onClick={handleDrivePicker}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-all border border-slate-200"
                title="Upload from Google Drive"
              >
                <Cloud size={18} />
              </button>
            </div>

            <div className="flex-1 flex items-center gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-500 transition-all">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask for recycling tips..."
                className="flex-1 bg-transparent px-3 py-2 outline-none text-sm font-medium"
              />
              <button
                onClick={handleSend}
                disabled={loading || (!input.trim() && !selectedImage)}
                className="w-10 h-10 bg-emerald-600 text-white rounded-xl flex items-center justify-center transition-all disabled:opacity-50 hover:bg-emerald-700 shadow-lg active:scale-95 shadow-emerald-200"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
