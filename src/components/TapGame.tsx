import React, { useState, useEffect, useRef } from 'react';
import { collection, doc, writeBatch, serverTimestamp, getDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, Play, Timer, Trophy, ArrowRight, RefreshCw, Sparkles, Flame, Medal, Loader2
} from 'lucide-react';
import { db, handleFirestoreError, auth } from '../firebase';
import { OperationType, UserProfile, TapSession } from '../types';

interface TapGameProps {
  userProfile: UserProfile;
  onSessionSaved: () => void; // Trigger list update on leaderboard
  bestScore: number;
  onUpdateBestScore: (newScore: number) => void;
}

interface ClickRipple {
  id: number;
  x: number;
  y: number;
}

export default function TapGame({ userProfile, onSessionSaved, bestScore, onUpdateBestScore }: TapGameProps) {
  const [gameState, setGameState] = useState<'idle' | 'active' | 'finished'>('idle');
  const [tapCount, setTapCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60.0); // 1 minute countdown
  
  // High-performance metrics
  const [ripples, setRipples] = useState<ClickRipple[]>([]);
  const rippleIdRef = useRef(0);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  
  // Real-time click tracking for CPS
  const clickTimestampsRef = useRef<number[]>([]);
  const [currentCps, setCurrentCps] = useState(0.0);

  // Status message state
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [recordBroken, setRecordBroken] = useState(false);

  // Track Clicks Per Second in a sliding 1-second window
  useEffect(() => {
    if (gameState !== 'active') {
      setCurrentCps(0);
      return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      // Remove clicks older than 1 second
      clickTimestampsRef.current = clickTimestampsRef.current.filter(ts => now - ts < 1000);
      setCurrentCps(clickTimestampsRef.current.length);
    }, 100);

    return () => clearInterval(interval);
  }, [gameState]);

  // Clean timer loops on unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, []);

  const startTimer = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    
    setTimeLeft(60.0);
    const startTimestamp = Date.now();
    const duration = 60000; // 60 seconds

    timerIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimestamp;
      const remaining = Math.max(0, (duration - elapsed) / 1000);
      
      setTimeLeft(parseFloat(remaining.toFixed(1)));

      if (elapsed >= duration) {
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        handleGameEnd();
      }
    }, 100);
  };

  const handleTap = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();

    if (gameState === 'finished') return;

    const now = Date.now();
    let nextState = gameState;

    // Start game on first click
    if (gameState === 'idle') {
      setGameState('active');
      nextState = 'active';
      setTapCount(0);
      clickTimestampsRef.current = [];
      startTimer();
    }

    // Increment score
    setTapCount(prev => prev + 1);
    clickTimestampsRef.current.push(now);

    // Physical tap ripple effect location coordinates inside standard bounding box
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const newRipple: ClickRipple = {
      id: rippleIdRef.current++,
      x,
      y
    };

    setRipples(prev => [...prev, newRipple]);

    // Cleanup ripple after animation is done
    setTimeout(() => {
      setRipples(prev => prev.filter(r => r.id !== newRipple.id));
    }, 600);
  };

  const handleGameEnd = () => {
    setGameState('finished');
  };

  // Run automatically when the game finishes to save to Firestore
  useEffect(() => {
    if (gameState !== 'finished') return;

    const saveTapsSessionAndScore = async () => {
      setSaving(true);
      setSaveSuccess(false);
      setRecordBroken(false);

      const activeUid = userProfile?.uid || auth.currentUser?.uid;
      if (!activeUid) {
        console.error('No authenticated user ID found when attempting to save the tap session.');
        setSaving(false);
        return;
      }

      const sessIdStr = `sess_${activeUid}_${Date.now()}`;
      const sessionsPath = `tap_sessions/${sessIdStr}`;

      try {
        const batch = writeBatch(db);

        // 1. Create session document under /tap_sessions
        const sessionRef = doc(db, 'tap_sessions', sessIdStr);
        const sessionData: TapSession = {
          userId: activeUid,
          userName: userProfile?.name || auth.currentUser?.displayName || 'Contestant',
          userPhoto: userProfile?.photoURL || auth.currentUser?.photoURL || '',
          tapCount: tapCount,
          tappedAt: serverTimestamp()
        };
        batch.set(sessionRef, sessionData);

        // 2. Adjust bestScore document if broken
        const isNewRecord = tapCount > bestScore;
        const userRef = doc(db, 'users', activeUid);

        if (isNewRecord) {
          batch.update(userRef, { 
            bestScore: tapCount 
          });

          setRecordBroken(true);
          onUpdateBestScore(tapCount);
        }

        // 3. Atomically commit both records
        await batch.commit();
        setSaveSuccess(true);
        onSessionSaved(); // Refresh Global Leaderboard
      } catch (err: any) {
        console.error('Error writing session metrics to Firestore', err);
        handleFirestoreError(err, OperationType.WRITE, sessionsPath);
      } finally {
        setSaving(false);
      }
    };

    saveTapsSessionAndScore();
  }, [gameState, tapCount]);

  const handleReset = () => {
    setGameState('idle');
    setTapCount(0);
    setTimeLeft(60.0);
    setSaveSuccess(false);
    setRecordBroken(false);
    setRipples([]);
    clickTimestampsRef.current = [];
  };

  // Dynamic feedback descriptor titles for game speed Rank
  const getSpeedRankMessage = (cpsVal: number) => {
    if (cpsVal === 0) return { title: 'READY', color: 'text-slate-400' };
    if (cpsVal < 4) return { title: 'Turtle speed 🐢', color: 'text-amber-500/80' };
    if (cpsVal < 7) return { title: 'Speedy runner ⚡', color: 'text-amber-500' };
    if (cpsVal < 10) return { title: 'Sonic drive 🛡️', color: 'text-orange-500' };
    return { title: 'HYPER-SPEED RIDER 🚀', color: 'text-red-500 font-extrabold animate-pulse' };
  };

  const getAccuracyDescription = (finalScore: number) => {
    if (finalScore < 150) return "A humble start. Focus your clicks!";
    if (finalScore < 300) return "Impressive wrist work! You have some real speed.";
    if (finalScore < 450) return "Master class tempo! A worthy competitor.";
    return "GODLIKE CLICKS! Pure adrenaline!";
  };

  const speedRank = getSpeedRankMessage(currentCps);

  // Circle progress stroke-dash calculation
  const strokeRadius = 120;
  const strokeCircumference = 2 * Math.PI * strokeRadius;
  const percentageTimeLeft = (timeLeft / 60) * 100;
  const strokeDashoffset = strokeCircumference - (percentageTimeLeft / 100) * strokeCircumference;

  return (
    <div className="flex flex-col items-center w-full max-w-lg mx-auto" id="tap-game-container">
      {/* Dynamic Header Metrics Dashboard */}
      <div className="w-full grid grid-cols-3 gap-3 mb-6">
        {/* Personal Best */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-sans">
            Personal Best
          </p>
          <div className="flex items-center justify-center gap-1 mt-0.5">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span className="text-lg font-bold font-mono text-amber-500">{bestScore}</span>
          </div>
        </div>

        {/* Live Active Countdown timer progress */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center relative overflow-hidden flex flex-col justify-center items-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-sans">
            Time Left
          </p>
          <div className="flex items-center justify-center gap-1 mt-0.5">
            <Timer className={`w-4 h-4 ${timeLeft < 10 && gameState === 'active' ? 'text-red-400 animate-bounce' : 'text-slate-300'}`} />
            <span className={`text-lg font-bold font-mono ${timeLeft < 10 && gameState === 'active' ? 'text-red-400' : 'text-slate-100'}`}>
              {timeLeft}s
            </span>
          </div>
        </div>

        {/* Clicks Per Second metric */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-sans">
            Speed (CPS)
          </p>
          <div className="flex items-center justify-center gap-1 mt-0.5">
            <Zap className={`w-4 h-4 ${currentCps > 7 ? 'text-orange-500 animate-bounce' : 'text-amber-500'}`} />
            <span className="text-lg font-bold font-mono">{currentCps.toFixed(1)}</span>
          </div>
        </div>
      </div>

      {/* Main Game Playing Screen Area */}
      {gameState !== 'finished' ? (
        <div className="flex flex-col items-center w-full relative min-h-[340px] justify-center">
          
          {/* Dynamic speed title notice overlay */}
          <div className="absolute top-0 text-center select-none pointer-events-none">
            <AnimatePresence mode="wait">
              <motion.p
                key={speedRank.title}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className={`text-xs uppercase tracking-wider font-semibold ${speedRank.color}`}
              >
                {speedRank.title}
              </motion.p>
            </AnimatePresence>
            {gameState === 'idle' && (
              <p className="text-xs text-slate-400 mt-1 font-sans">
                First click starts the clock!
              </p>
            )}
          </div>

          {/* Large Circular Game Tap Button */}
          <div className="relative w-72 h-72 flex items-center justify-center">
            {/* SVG Progress Circle behind */}
            <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none select-none z-0">
              {/* Target Background Ring */}
              <circle
                cx="144"
                cy="144"
                r={strokeRadius}
                fill="none"
                stroke="rgba(255, 255, 255, 0.05)"
                strokeWidth="6"
              />
              {/* Elapsed timer stroke */}
              {gameState === 'active' && (
                <motion.circle
                  cx="144"
                  cy="144"
                  r={strokeRadius}
                  fill="none"
                  stroke="url(#progress-gradient)"
                  strokeWidth="8"
                  strokeDasharray={strokeCircumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              )}
              {/* Gradients */}
              <defs>
                <linearGradient id="progress-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
              </defs>
            </svg>

            <motion.button
              id="tap-button-clicker"
              onClick={handleTap}
              whileTap={{ scale: 0.93 }}
              className={`
                relative w-56 h-56 rounded-full flex flex-col items-center justify-center z-10
                transition-all duration-150 cursor-pointer overflow-hidden select-none outline-none focus:outline-none
                ${gameState === 'active' 
                  ? 'bg-gradient-to-tr from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 border-2 border-white/30 text-white shadow-[0_0_50px_rgba(245,158,11,0.4)]' 
                  : 'bg-white/5 hover:bg-white/10 border-2 border-amber-500/25 text-white shadow-[0_8px_32px_0_rgba(0,0,0,0.4)]'
                }
              `}
            >
              {/* Ripple Sparks Injection */}
              {ripples.map((ripple) => (
                <span
                  key={ripple.id}
                  className="absolute bg-white/30 rounded-full animate-ping pointer-events-none"
                  style={{
                    width: '60px',
                    height: '60px',
                    left: ripple.x - 30,
                    top: ripple.y - 30,
                  }}
                />
              ))}

              {/* Text overlays inside click button */}
              {gameState === 'idle' ? (
                <>
                  <Play className="w-10 h-10 mb-1 text-amber-500 animate-pulse" />
                  <span className="text-xl font-bold tracking-wider font-sans text-amber-500">TAP ME</span>
                  <span className="text-[10px] text-slate-300 uppercase tracking-widest font-sans mt-0.5">
                    To Start
                  </span>
                </>
              ) : (
                <>
                  <span className="text-6xl font-black font-mono tracking-tighter text-white animate-scale">
                    {tapCount}
                  </span>
                  <span className="text-xs text-orange-200 tracking-widest uppercase font-semibold font-sans mt-1">
                    TAPS
                  </span>
                </>
              )}
            </motion.button>
          </div>
        </div>
      ) : (
        /* Game Summary finished Card Screen */
        <motion.div
          id="tap-game-summary"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 md:p-8 text-center space-y-6 relative overflow-hidden"
        >
          {/* Confetti or record background burst sparks effect */}
          {recordBroken && (
            <div className="absolute inset-x-0 -top-20 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none animate-pulse" />
          )}

          <div className="space-y-2">
            {recordBroken ? (
              <div className="flex flex-col items-center">
                <div className="p-3 bg-amber-500/20 border border-amber-500/30 rounded-full text-amber-400 mb-2 animate-bounce">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold font-sans text-amber-400 tracking-tight uppercase flex items-center gap-1.5">
                  🏆 New Personal Best! 🏆
                </h3>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="p-3 bg-amber-500/15 border border-amber-500/25 rounded-full text-amber-400 mb-2">
                  <Flame className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold font-sans text-slate-200 tracking-tight">
                  TRIAL COMPLETED
                </h3>
              </div>
            )}
            <p className="text-xs text-slate-400 font-sans">
              Score card processed and uploaded
            </p>
          </div>

          {/* Stats block displays */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-black/30 border border-white/5 p-4 rounded-xl">
              <span className="block text-[10px] text-slate-400 uppercase tracking-widest mb-1">
                Taps Registered
              </span>
              <span className="text-3xl font-extrabold font-mono text-amber-500">
                {tapCount}
              </span>
            </div>
            <div className="bg-black/30 border border-white/5 p-4 rounded-xl">
              <span className="block text-[10px] text-slate-400 uppercase tracking-widest mb-1">
                Average CPS
              </span>
              <span className="text-3xl font-extrabold font-mono text-orange-500">
                {(tapCount / 60).toFixed(2)}
              </span>
            </div>
          </div>

          <p className="text-sm text-slate-300 font-sans italic px-4">
            "{getAccuracyDescription(tapCount)}"
          </p>

          <div className="pt-2">
            <div className="flex flex-col gap-2.5">
              <button
                onClick={handleReset}
                disabled={saving}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 border border-white/10 text-white rounded-xl py-3 text-sm font-semibold tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Syncing high score...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    <span>Try Again</span>
                  </>
                )}
              </button>
              
              {saveSuccess && (
                <p className="text-[11px] text-emerald-400 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Score successfully recorded to Global Leaderboard!</span>
                </p>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function CheckCircle2({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>
  );
}
