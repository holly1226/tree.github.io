
import React, { useEffect, useRef, useState } from 'react';
import { initializeVision, processVideoFrame, detectEmotion, detectGesture } from './services/visionService';
import ForestSketch from './components/ForestSketch';
import { Emotion, ForestState, HandGesture, HandInteraction, Season } from './types';
import { Zap, Loader2, AlertCircle, Sparkles, Wind } from 'lucide-react';

const App: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const p5InstanceRef = useRef<any>(null);
  const lastGestureTime = useRef<number>(0); 
  const emotionBuffer = useRef<Emotion[]>([]); 

  const [forestState, setForestState] = useState<ForestState>({
    emotion: Emotion.NEUTRAL,
    emotionConfidence: 0,
    season: Season.SPRING,
    health: 100,
    dayTime: 0.5,
    windSpeed: 10
  });

  const [handInteraction, setHandInteraction] = useState<HandInteraction>({
    x: 0,
    y: 0,
    gesture: HandGesture.NONE,
    isActive: false
  });

  // Setup Webcam and Vision
  useEffect(() => {
    let mounted = true;
    const startWebcam = async () => {
      try {
        await initializeVision();
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 640 }, 
            height: { ideal: 480 },
            facingMode: "user"
          },
          audio: false 
        });
        
        if (mounted && videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadeddata = () => {
            if (videoRef.current) {
              videoRef.current.play().catch(e => console.error("Play error:", e));
              setLoading(false);
              requestAnimationFrame(loop);
            }
          };
        }
      } catch (err) {
        console.error("Camera/Vision init failed:", err);
        if (mounted) {
          setError("Failed to initialize camera or AI models. Please ensure permissions are granted.");
          setLoading(false);
        }
      }
    };

    startWebcam();
    return () => { mounted = false; };
  }, []);

  // Main Loop
  const loop = () => {
    if (!videoRef.current || videoRef.current.paused || videoRef.current.ended) {
      requestAnimationFrame(loop);
      return;
    }

    const results = processVideoFrame(videoRef.current, Date.now());
    
    if (results) {
      if (results.faceResult && results.faceResult.faceBlendshapes.length > 0) {
        const { emotion, confidence } = detectEmotion(results.faceResult.faceBlendshapes);
        emotionBuffer.current.push(emotion);
        if (emotionBuffer.current.length > 30) emotionBuffer.current.shift();
        const counts: Record<string, number> = {};
        emotionBuffer.current.forEach(e => { counts[e] = (counts[e] || 0) + 1; });
        const dominantEmotion = Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b) as Emotion;
        if (counts[dominantEmotion] > 18) {
           setForestState(prev => prev.emotion !== dominantEmotion ? { ...prev, emotion: dominantEmotion, emotionConfidence: Math.round(confidence * 100) } : prev);
        }
      }

      if (results.handResult && results.handResult.landmarks.length > 0) {
        const landmarks = results.handResult.landmarks;
        const gesture = detectGesture(landmarks);
        const tipX = landmarks[0][8].x; 
        const tipY = landmarks[0][8].y;
        setHandInteraction({
          x: (1 - tipX) * window.innerWidth,
          y: tipY * window.innerHeight,
          gesture,
          isActive: true
        });

        const now = Date.now();
        if (now - lastGestureTime.current > 2000 && gesture === HandGesture.TWO_FINGER_POINT) { 
             setForestState(prev => {
               const seasons = [Season.SPRING, Season.SUMMER, Season.AUTUMN, Season.WINTER];
               const nextIdx = (seasons.indexOf(prev.season) + 1) % 4;
               return { ...prev, season: seasons[nextIdx] };
             });
             lastGestureTime.current = now;
        }
      } else {
        setHandInteraction(prev => ({ ...prev, isActive: false }));
      }
    }
    requestAnimationFrame(loop);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-900 text-white font-sans">
      
      {/* Background Canvas */}
      <ForestSketch 
        forestState={forestState} 
        handInteraction={handInteraction}
        onCanvasReady={(p5) => { p5InstanceRef.current = p5; }}
      />

      {/* Loading */}
      {(loading || error) && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm px-4 text-center">
          {error ? (
            <>
              <AlertCircle className="w-12 h-12 text-red-400 mb-4" />
              <h2 className="text-xl font-light text-red-100">{error}</h2>
              <button onClick={() => window.location.reload()} className="mt-4 px-4 py-2 bg-red-900/50 rounded-lg hover:bg-red-900/80 transition">Try Again</button>
            </>
          ) : (
            <>
              <Loader2 className="w-12 h-12 text-emerald-400 animate-spin mb-4" />
              <h2 className="text-xl font-light text-emerald-100">Connecting to Nature...</h2>
            </>
          )}
        </div>
      )}

      {/* MAIN UI */}
      <div className="absolute inset-0 z-10 pointer-events-none p-6 flex flex-col justify-between">
        
        {/* HEADER */}
        <div className="flex justify-between items-start">
          <div className="pointer-events-auto bg-black/20 backdrop-blur-lg rounded-2xl p-6 border border-white/5 shadow-2xl transition-all hover:bg-black/30">
            <h1 className="text-3xl font-light tracking-wide bg-gradient-to-r from-emerald-200 to-teal-100 bg-clip-text text-transparent mb-1 font-serif">
              Healing Forest
            </h1>
            <p className="text-xs uppercase tracking-widest text-emerald-200/50 mb-4">Interactive Zen Garden</p>
            
            <div className="flex items-center gap-4 text-sm font-light text-white/80">
              <div className="flex flex-col">
                <span className="text-[10px] text-white/40 uppercase">Emotion</span>
                <span className="text-lg">{forestState.emotion}</span>
              </div>
              <div className="w-px h-8 bg-white/10"></div>
              <div className="flex flex-col">
                <span className="text-[10px] text-white/40 uppercase">Season</span>
                <span className="text-lg">{forestState.season}</span>
              </div>
            </div>
          </div>

          {/* WEBCAM */}
          <div className="pointer-events-auto w-32 h-24 rounded-lg overflow-hidden border border-white/10 shadow-2xl relative bg-black/50 grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all duration-500">
             <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform -scale-x-100" />
          </div>
        </div>

        {/* CONTROLS HELP */}
        <div className="flex justify-end items-end">
           <div className="pointer-events-auto bg-black/20 backdrop-blur-lg rounded-xl p-5 border border-white/5">
              <div className="text-[11px] text-gray-300 uppercase tracking-wider font-medium">
                <ul className="space-y-3">
                   <li className="flex items-center gap-3">
                     <span className="p-2 bg-emerald-500/20 rounded-full"><Sparkles className="w-4 h-4 text-emerald-400" /></span>
                     <span>Hold Palm: Plant & Nurture</span>
                   </li>
                   <li className="flex items-center gap-3">
                     <span className="p-2 bg-blue-500/20 rounded-full"><Wind className="w-4 h-4 text-blue-400" /></span>
                     <span>Two Fingers: Change Season</span>
                   </li>
                </ul>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default App;
