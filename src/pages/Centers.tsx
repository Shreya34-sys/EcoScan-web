import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, Phone, Clock, Search, Map as MapIcon, Layers, Info, Share2 } from 'lucide-react';
import { motion } from 'motion/react';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow } from '@vis.gl/react-google-maps';
import { toast } from 'react-hot-toast';

interface Center {
  id: string;
  name: string;
  address: string;
  distance: string;
  types: string[];
  open: boolean;
  coords: { lat: number, lng: number };
}

const MAP_ID = 'eco_centers_map'; // You might need a real Map ID for Advanced Markers in production

export function Centers() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCenter, setSelectedCenter] = useState<Center | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [mapCenter, setMapCenter] = useState<{ lat: number, lng: number }>({ lat: 37.7749, lng: -122.4194 });

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(loc);
          setMapCenter(loc);
        },
        (error) => {
          console.warn("Geolocation Error:", error);
        }
      );
    }
  }, []);

  const handleShare = async (center: Center, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    
    const shareData = {
      title: center.name,
      text: `Check out ${center.name}! 📍 ${center.address}. Let's recycle together! ♻️ #EcoScan`,
      url: window.location.href
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${shareData.text} \n${shareData.url}`);
        toast.success('Center details copied to clipboard!');
      }
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  const centers: Center[] = [
    {
      id: '1',
      name: 'Emerald City Recycling',
      address: '123 Green Ave, Eco Park',
      distance: '1.2 km',
      types: ['Paper', 'Plastic', 'E-Waste'],
      open: true,
      coords: { lat: 37.7749, lng: -122.4194 }
    },
    {
      id: '2',
      name: 'Hazardous Waste Central',
      address: '45 Safety Road, Industrial District',
      distance: '3.5 km',
      types: ['Hazardous', 'Chemicals', 'Batteries'],
      open: false,
      coords: { lat: 37.7849, lng: -122.4094 }
    },
    {
      id: '3',
      name: 'Organic Composting Hub',
      address: '88 Bloom Street, Garden Valley',
      distance: '0.8 km',
      types: ['Food Waste', 'Organic', 'Garden'],
      open: true,
      coords: { lat: 37.7649, lng: -122.4294 }
    }
  ];

  const filteredCenters = centers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.types.some(t => t.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || import.meta.env.VITE_GOOGLE_API_KEY;

  if (!apiKey) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-center p-8 bg-slate-50 rounded-[3rem] border-4 border-dashed border-slate-200">
        <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 mb-6">
          <Info size={40} />
        </div>
        <h2 className="text-2xl font-black text-slate-800 mb-2">Google Maps API Key Missing</h2>
        <p className="text-slate-500 max-w-md font-medium">
          To see the recycling centers map, please add <code className="bg-slate-200 px-1.5 py-0.5 rounded text-slate-800">VITE_GOOGLE_MAPS_API_KEY</code> to your environment variables.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
      {/* Header Info */}
      <div className="md:col-span-12 space-y-4">
         <h2 className="text-3xl font-black text-slate-800">Recycling Map</h2>
         <p className="text-slate-500 font-medium">Find verified collection hubs near your current footprint.</p>
      </div>

      {/* List Section */}
      <div className="md:col-span-5 space-y-6">
        <div className="glass-panel p-2 flex items-center gap-2">
          <div className="pl-4 text-slate-400">
            <Search size={20} />
          </div>
          <input 
            type="text" 
            placeholder="Search by center or material..."
            className="flex-1 px-2 py-3 bg-transparent outline-none text-sm font-medium"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="space-y-4 max-h-[65vh] overflow-y-auto custom-scrollbar pr-2">
          {filteredCenters.map((center, i) => (
            <motion.div 
              key={center.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              onClick={() => setSelectedCenter(center)}
              className={`glass-card p-5 transition-all cursor-pointer group ${selectedCenter?.id === center.id ? 'ring-2 ring-emerald-500 bg-white' : 'hover:bg-white/60'}`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 ${center.open ? 'bg-emerald-500' : 'bg-slate-400'} rounded-2xl flex items-center justify-center text-white shadow-lg transition-transform group-hover:scale-110`}>
                  <MapPin size={24} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-800 group-hover:text-emerald-600 transition-colors">{center.name}</h4>
                    <div className="flex items-center gap-2">
                       <button 
                         onClick={(e) => handleShare(center, e)}
                         className="p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all"
                       >
                         <Share2 size={16} />
                       </button>
                       <span className="text-[10px] font-black text-slate-400 uppercase">{center.distance}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{center.address}</p>
                  <div className="flex items-center gap-3 mt-4">
                    <div className="flex items-center gap-1.5 px-2 py-1 bg-slate-100 rounded-lg text-[10px] font-bold text-slate-500 uppercase">
                      <Layers size={12} />
                      {center.types.join(', ')}
                    </div>
                    <span className={`text-[10px] font-black uppercase ${!center.open ? 'text-red-500' : 'text-emerald-600'}`}>
                      {center.open ? 'Open' : 'Closed'}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Real Map Section */}
      <div className="md:col-span-7 glass-panel overflow-hidden h-[75vh] relative bg-slate-100 border-4 border-white shadow-2xl rounded-[3rem]">
        <APIProvider apiKey={apiKey}>
          <Map
            center={mapCenter}
            onCenterChanged={(ev) => setMapCenter(ev.detail.center)}
            defaultZoom={13}
            mapId={MAP_ID}
            gestureHandling={'greedy'}
            disableDefaultUI={false}
            className="w-full h-full"
          >
            {userLocation && (
              <AdvancedMarker position={userLocation}>
                <div className="relative flex items-center justify-center">
                  <div className="absolute w-8 h-8 bg-blue-500/20 rounded-full animate-ping" />
                  <div className="relative w-4 h-4 bg-blue-500 border-2 border-white rounded-full shadow-lg" />
                </div>
              </AdvancedMarker>
            )}

            {filteredCenters.map((center) => (
              <AdvancedMarker
                key={center.id}
                position={center.coords}
                onClick={() => {
                  setSelectedCenter(center);
                  setMapCenter(center.coords);
                }}
              >
                <Pin 
                  background={center.open ? '#10b981' : '#64748b'} 
                  glyphColor={'#fff'} 
                  borderColor={'#fff'} 
                />
              </AdvancedMarker>
            ))}

            {selectedCenter && (
              <InfoWindow
                position={selectedCenter.coords}
                onCloseClick={() => setSelectedCenter(null)}
              >
                <div className="p-3 min-w-[180px]">
                  <div className="flex items-center justify-between gap-3">
                    <h5 className="font-bold text-slate-800 text-sm leading-tight">{selectedCenter.name}</h5>
                    <button 
                      onClick={() => handleShare(selectedCenter)}
                      className="text-slate-400 hover:text-emerald-500"
                    >
                      <Share2 size={14} />
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">{selectedCenter.address}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-full ${selectedCenter.open ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                      {selectedCenter.open ? 'Open' : 'Closed'}
                    </span>
                    <span className="text-[9px] font-bold text-slate-400">{selectedCenter.distance}</span>
                  </div>
                </div>
              </InfoWindow>
            )}
          </Map>

          {userLocation && (
            <button 
              onClick={() => setMapCenter(userLocation)}
              className="absolute bottom-6 right-6 z-10 w-12 h-12 bg-white rounded-2xl shadow-xl flex items-center justify-center text-blue-500 hover:text-white hover:bg-blue-500 transition-all border-2 border-white"
            >
              <Navigation size={24} />
            </button>
          )}
        </APIProvider>

        <div className="absolute top-6 right-6 z-10">
          <div className="px-3 py-1 bg-white/90 backdrop-blur-md rounded-full border border-white shadow-sm flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-[10px] text-slate-700 font-bold uppercase tracking-widest">Live Map</span>
          </div>
        </div>
      </div>
    </div>
  );
}
