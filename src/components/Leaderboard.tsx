import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, Medal, Calendar, ShieldCheck, Gamepad2, Hourglass, Search, ChevronRight, Play 
} from 'lucide-react';
import { db, handleFirestoreError } from '../firebase';
import { OperationType, TapSession } from '../types';

interface LeaderboardProps {
  currentUserId: string;
}

export default function Leaderboard({ currentUserId }: LeaderboardProps) {
  const [sessions, setSessions] = useState<TapSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'top' | 'recent'>('top');

  useEffect(() => {
    setLoading(true);
    setErrorText(null);

    const pathStr = 'tap_sessions';
    
    // Configure query based on tab toggles
    const baseCol = collection(db, pathStr);
    const q = activeTab === 'top'
      ? query(baseCol, orderBy('tapCount', 'desc'), limit(50))
      : query(baseCol, orderBy('tappedAt', 'desc'), limit(50));

    // Dynamic Firebase onSnapshot Subscription
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const loadedSessions: TapSession[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          loadedSessions.push({
            sessionId: doc.id,
            userId: data.userId,
            userName: data.userName || 'Anonymous Player',
            userPhoto: data.userPhoto || '',
            tapCount: data.tapCount || 0,
            tappedAt: data.tappedAt
          });
        });
        setSessions(loadedSessions);
        setLoading(false);
      },
      (error) => {
        console.error('Leaderboard error: ', error);
        setErrorText('Failed to sync leaderboard. Please ensure your Firebase security rules are deployed.');
        setLoading(false);
        // Standard diagnostic wrap
        handleFirestoreError(error, OperationType.LIST, pathStr);
      }
    );

    return () => unsubscribe();
  }, [activeTab]);

  // Convert Firestore Timestamp/Date to clean human string representation
  const formatTappedDate = (timestamp: any): string => {
    if (!timestamp) return 'Just now';
    
    try {
      let date: Date;
      if (typeof timestamp.toDate === 'function') {
        date = timestamp.toDate();
      } else if (timestamp instanceof Date) {
        date = timestamp;
      } else if (typeof timestamp === 'string' || typeof timestamp === 'number') {
        date = new Date(timestamp);
      } else {
        return 'Recently';
      }

      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return 'Some time ago';
    }
  };

  const getUserRankBadge = (rank: number) => {
    if (rank === 1) return <span className="flex items-center justify-center w-6 h-6 bg-amber-500/25 text-amber-400 border border-amber-500/40 rounded-full font-bold text-xs">👑 1</span>;
    if (rank === 2) return <span className="flex items-center justify-center w-6 h-6 bg-slate-300/20 text-slate-300 border border-slate-300/30 rounded-full font-bold text-xs">🥈 2</span>;
    if (rank === 3) return <span className="flex items-center justify-center w-6 h-6 bg-amber-700/25 text-amber-600 border border-amber-700/30 rounded-full font-bold text-xs">🥉 3</span>;
    return <span className="flex items-center justify-center w-6 h-6 bg-white/5 text-slate-300 rounded-full text-xs font-semibold font-mono">{rank}</span>;
  };

  return (
    <div className="w-full flex flex-col h-full" id="leaderboard-view-container">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 text-left">
        <div>
          <h2 className="text-2xl font-bold font-sans tracking-tight text-white flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-400" />
            <span>Championship Leaderboard</span>
          </h2>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Real-time global scores of one-minute tap trials
          </p>
        </div>

        {/* Tab Filters */}
        <div className="flex p-0.5 bg-black/20 rounded-xl max-w-[280px]">
          <button
            onClick={() => setActiveTab('top')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition cursor-pointer flex-1 ${activeTab === 'top' ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/10 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
          >
            All-Time Highs
          </button>
          <button
            onClick={() => setActiveTab('recent')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition cursor-pointer flex-1 ${activeTab === 'recent' ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/10 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Live Sessions
          </button>
        </div>
      </div>

      {/* Main Grid Content Panels */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <Hourglass className="w-8 h-8 text-amber-500 animate-spin" />
          <p className="text-xs text-slate-300 font-sans">
            Syncing championship leaderboard scores...
          </p>
        </div>
      ) : errorText ? (
        <div className="flex flex-col items-center justify-center py-12 p-6 bg-red-500/10 border border-red-500/20 rounded-xl text-center space-y-2">
          <Medal className="w-8 h-8 text-red-400" />
          <p className="text-sm font-semibold text-red-200">{errorText}</p>
          <p className="text-xs text-slate-400">
            Ensure your Firestore Database is provisioned and security rules are fully deployed.
          </p>
        </div>
      ) : sessions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 p-8 bg-white/5 border border-white/10 rounded-xl text-center space-y-4">
          <Gamepad2 className="w-10 h-10 text-slate-500" />
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
              No entries logged yet
            </h4>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">
              Be the very first player to participate! Return to the Dashboard, hit "Tap Me", and submit a high score.
            </p>
          </div>
        </div>
      ) : (
        /* Leaderboard table */
        <div className="overflow-hidden border border-white/10 rounded-xl bg-black/15 shadow-inner">
          <div className="overflow-y-auto max-h-[460px] divide-y divide-white/5">
            
            <AnimatePresence mode="popLayout">
              {sessions.map((session, index) => {
                const isCurrentUser = session.userId === currentUserId;
                const rankNum = index + 1;
                
                return (
                  <motion.div
                    key={session.sessionId || index}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: Math.min(index * 0.03, 0.4) }}
                    className={`
                      flex items-center justify-between p-3.5 px-4 transition-colors text-left
                      ${isCurrentUser ? 'bg-amber-500/10 font-semibold text-white border-l-4 border-amber-500' : 'hover:bg-white/5'}
                    `}
                  >
                    {/* Left: Rank & Profiler details */}
                    <div className="flex items-center gap-3 md:gap-4 truncate">
                      {/* Rank tag */}
                      <div className="w-8 font-semibold shrink-0 text-center">
                        {getUserRankBadge(rankNum)}
                      </div>

                      {/* Avatar */}
                      <div className="w-10 h-10 rounded-md bg-white/5 border border-white/10 p-0.5 overflow-hidden shrink-0 flex items-center justify-center">
                        {session.userPhoto ? (
                          <img 
                            src={session.userPhoto} 
                            alt={session.userName} 
                            className="w-full h-full object-cover rounded" 
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <span className="text-sm font-bold uppercase text-slate-300">
                            {session.userName.charAt(0)}
                          </span>
                        )}
                      </div>

                      {/* Label details */}
                      <div className="truncate text-left space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className={`${isCurrentUser ? 'text-amber-200' : 'text-slate-100'} text-sm font-medium truncate`}>
                            {session.userName}
                          </span>
                          {isCurrentUser && (
                            <span className="px-1.5 py-0.5 bg-amber-500/20 border border-amber-500/30 text-[9px] rounded font-bold uppercase tracking-widest text-amber-400 shrink-0 select-none">
                              You
                            </span>
                          )}
                        </div>
                        <span className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                          <Calendar className="w-3 h-3 text-slate-500 shrink-0" />
                          <span>{formatTappedDate(session.tappedAt)}</span>
                        </span>
                      </div>
                    </div>

                    {/* Right: Score counts */}
                    <div className="shrink-0 text-right pl-3">
                      <div className="flex items-baseline justify-end gap-1">
                        <span className="text-xl font-bold font-mono tracking-tight text-white">
                          {session.tapCount}
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                          taps
                        </span>
                      </div>
                      <span className="text-[9px] text-slate-400 font-mono">
                        {(session.tapCount / 60).toFixed(2)} cps
                      </span>
                    </div>

                  </motion.div>
                );
              })}
            </AnimatePresence>

          </div>
          
          <div className="p-3 bg-black/25 border-t border-white/5 text-center text-[10px] text-slate-400 font-sans">
            Displaying the top 50 recorded trials. Keep playing to climb!
          </div>
        </div>
      )}
    </div>
  );
}
