import React, { useState, useEffect } from 'react';
import { signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, Mail, Phone, Calendar, Trophy, Gamepad2, LogOut, ArrowUpRight, Flame, Layers 
} from 'lucide-react';
import { auth, db, handleFirestoreError } from '../firebase';
import { OperationType, UserProfile } from '../types';
import GlassCard from './GlassCard';
import TapGame from './TapGame';
import Leaderboard from './Leaderboard';

interface DashboardProps {
  user: any; // Firebase Auth User
  onLogout: () => void;
}

export default function Dashboard({ user, onLogout }: DashboardProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'arena' | 'leaderboard'>('arena');
  const [personalBest, setPersonalBest] = useState(0);

  // Load profile from Firestore
  useEffect(() => {
    const fetchUserProfile = async () => {
      setLoading(true);
      const userDocPath = `users/${user.uid}`;
      try {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data();
          const loadedProfile: UserProfile = {
            uid: data.uid || user.uid,
            name: data.name || 'Contestant',
            email: data.email || user.email,
            phone: data.phone || 'Not provided',
            photoURL: data.photoURL || '',
            createdAt: data.createdAt ? new Date(data.createdAt.seconds * 1000).toISOString() : new Date().toISOString(),
            bestScore: data.bestScore || 0
          };
          setProfile(loadedProfile);
          setPersonalBest(loadedProfile.bestScore || 0);
                } else {
          // Fallback if doc is not created yet
          console.warn('User document does not exist in Firestore. Creating standard user profile.');
          const fallbackProfile: UserProfile = {
            uid: user.uid,
            name: user.displayName || 'Contestant',
            email: user.email || '',
            phone: 'Not provided',
            photoURL: user.photoURL || '',
            createdAt: new Date().toISOString(),
            bestScore: 0
          };

          try {
            await setDoc(doc(db, 'users', user.uid), {
              uid: fallbackProfile.uid,
              name: fallbackProfile.name,
              email: fallbackProfile.email,
              phone: fallbackProfile.phone,
              photoURL: fallbackProfile.photoURL,
              createdAt: serverTimestamp(),
              bestScore: 0
            });
            console.log('Successfully auto-created missing user profile in Firestore.');
          } catch (createErr) {
            console.error('Failed to auto-create user profile in Firestore: ', createErr);
          }

          setProfile(fallbackProfile);
        }
      } catch (err: any) {
        console.error('Failed to read user profile: ', err);
        handleFirestoreError(err, OperationType.GET, userDocPath);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchUserProfile();
    }
  }, [user]);

  // Convert ISO creation date to clean chronological local display formats
  const formatJoinDate = (isoStr: string): string => {
    try {
      const date = new Date(isoStr);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return 'Some time ago';
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      onLogout();
    } catch (err) {
      console.error('Logout error: ', err);
    }
  };

  const updateBestScoreInState = (newScore: number) => {
    setPersonalBest(newScore);
    if (profile) {
      setProfile({
        ...profile,
        bestScore: newScore
      });
    }
  };

  if (loading) {
    return (
      <div id="dashboard-loading" className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <svg className="animate-spin h-10 w-10 text-amber-500" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <p className="text-sm text-amber-200/80 font-sans tracking-wide animate-pulse">
          Syncing profile and session metrics...
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-6" id="applet-dashboard">
      {/* 1. Header Toolbar */}
      <nav className="flex flex-col md:flex-row md:items-center justify-between p-4 md:p-6 bg-black/40 backdrop-blur-md border border-white/10 rounded-3xl gap-4 z-10 relative">
        
        {/* User Identity Info Left */}
        <div className="flex items-center gap-3.5 text-left">
          <div className="w-12 h-12 bg-gradient-to-tr from-amber-500 to-orange-600 rounded-xl shadow-lg shadow-orange-500/20 p-0.5 overflow-hidden flex items-center justify-center font-bold">
            {profile?.photoURL ? (
              <img 
                src={profile.photoURL} 
                alt={profile.name} 
                className="w-full h-full object-cover rounded-lg" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <User className="w-6 h-6 text-white" />
            )}
          </div>
          
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg md:text-xl font-bold font-sans tracking-tight text-white leading-none">
                {profile?.name}
              </h1>
              <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] uppercase font-bold tracking-widest flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                Email Verified
              </div>
            </div>
            <p className="text-xs text-slate-400 font-sans mt-1">
              Registered ID: <span className="font-mono text-slate-200">{profile?.uid?.substring(0, 8)}...</span>
            </p>
          </div>
        </div>

        {/* Center Tab Swappers */}
        <div className="flex p-1 bg-black/40 border border-white/10 rounded-2xl self-start md:self-center">
          <button
            onClick={() => setActiveTab('arena')}
            className={`px-5 py-2 rounded-xl text-xs font-semibold tracking-wide transition cursor-pointer flex items-center gap-1.5 ${activeTab === 'arena' ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/10' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>Championship Arena</span>
          </button>
          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`px-5 py-2 rounded-xl text-xs font-semibold tracking-wide transition cursor-pointer flex items-center gap-1.5 ${activeTab === 'leaderboard' ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/10' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Global Leaderboard</span>
          </button>
        </div>

        {/* Right Logout buttons */}
        <button
          onClick={handleSignOut}
          className="px-4 py-2 text-xs font-semibold border border-white/10 hover:border-red-500/20 hover:bg-red-500/10 text-slate-300 hover:text-red-300 rounded-xl transition flex items-center justify-center gap-1.5 self-end md:self-auto cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </nav>

      {/* 2. Primary Layout Grid panels */}
      <AnimatePresence mode="wait">
        {activeTab === 'arena' ? (
          <motion.div
            key="arena-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            {/* Left Col: User Information profile specs cards */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2rem] p-6 flex flex-col items-center text-center">
                <div className="w-24 h-24 rounded-full mb-4 border-2 border-amber-500/50 p-1 shadow-2xl shadow-amber-500/10 relative">
                  {profile?.photoURL ? (
                    <img 
                      src={profile.photoURL} 
                      alt="Profile" 
                      className="w-full h-full object-cover rounded-full bg-[#0a0a0c]" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-white/5 flex items-center justify-center">
                      <User className="w-10 h-10 text-amber-500/50" />
                    </div>
                  )}
                  <div className="absolute -bottom-1 -right-1 bg-gradient-to-tr from-amber-500 to-orange-600 border border-white/20 p-1.5 rounded-full text-white shadow-md shadow-orange-500/20">
                    <Flame className="w-3 h-3" />
                  </div>
                </div>
                
                <h2 className="text-xl font-bold text-white tracking-tight">{profile?.name}</h2>
                <p className="text-amber-500 text-xs mt-1 uppercase tracking-widest font-bold">Pro Member</p>
                
                <div className="w-full space-y-3 pt-6 mt-6 border-t border-white/5">
                  <div className="flex flex-col items-start">
                    <span className="text-[10px] uppercase tracking-widest text-amber-500/70 font-semibold mb-0.5">Full Name</span>
                    <span className="text-sm text-slate-300 truncate w-full text-left font-medium">{profile?.name}</span>
                  </div>
                  
                  <div className="flex flex-col items-start bg-transparent">
                    <span className="text-[10px] uppercase tracking-widest text-amber-500/70 font-semibold mb-0.5">Email Address</span>
                    <span className="text-sm text-slate-300 truncate w-full text-left font-mono">{profile?.email}</span>
                  </div>

                  <div className="flex flex-col items-start bg-transparent">
                    <span className="text-[10px] uppercase tracking-widest text-amber-500/70 font-semibold mb-0.5">Phone Number</span>
                    <span className="text-sm text-slate-300 truncate w-full text-left">{profile?.phone}</span>
                  </div>

                  <div className="flex flex-col items-start bg-transparent">
                    <span className="text-[10px] uppercase tracking-widest text-amber-500/70 font-semibold mb-0.5">Member Since</span>
                    <span className="text-sm text-slate-300 truncate w-full text-left">{profile ? formatJoinDate(profile.createdAt) : 'Recently'}</span>
                  </div>
                </div>
              </div>

              {/* Quick Settings Widget */}
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs uppercase tracking-widest text-slate-400 mb-4 font-bold">Quick Settings</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                      <span className="text-sm text-slate-200">Notification Toggle</span>
                      <div className="w-8 h-4 bg-amber-600 rounded-full relative cursor-pointer"><div className="absolute right-1 top-1 w-2 h-2 bg-white rounded-full"></div></div>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl bg-white/5 opacity-50">
                      <span className="text-sm text-slate-400">Privacy Mode</span>
                      <div className="w-8 h-4 bg-slate-700 rounded-full relative"><div className="absolute left-1 top-1 w-2 h-2 bg-white rounded-full"></div></div>
                    </div>
                  </div>
                </div>
                <div className="text-[10px] text-slate-500 mt-6 font-mono text-left">
                  TAP ENGINE: SECURE CONNECTION
                </div>
              </div>
            </div>

            {/* Right Col: Active Tap speed Clicker game */}
            <div className="lg:col-span-8">
              <GlassCard className="h-full flex flex-col justify-center">
                <div className="mb-6 text-left border-b border-white/5 pb-4">
                  <h3 className="text-lg font-bold text-white font-sans tracking-tight flex items-center gap-2">
                    <Gamepad2 className="w-5 h-5 text-amber-500" />
                    <span>Arena Speed Trial</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Saturate your clicks! How many times can you trigger the tap key in 60s?
                  </p>
                </div>
                
                <TapGame 
                  userProfile={profile as UserProfile} 
                  onSessionSaved={() => {}} // Dynamic refresh handled natively inside leaderboard snap
                  bestScore={personalBest}
                  onUpdateBestScore={updateBestScoreInState}
                />
              </GlassCard>
            </div>
          </motion.div>
        ) : (
          /* Leaderboard Screen tabs */
          <motion.div
            key="leaderboard-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
          >
            <GlassCard>
              <Leaderboard currentUserId={user.uid} />
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
