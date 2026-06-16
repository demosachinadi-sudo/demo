import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, Flame, Cpu, ArrowUpRight, CheckCircle } from 'lucide-react';
import { auth } from './firebase';
import GlassCard from './components/GlassCard';
import LoginForm from './components/LoginForm';
import SignupForm from './components/SignupForm';
import EmailVerificationNotice from './components/EmailVerificationNotice';
import Dashboard from './components/Dashboard';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isVerified, setIsVerified] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  
  // Auth view toggles: 'login' | 'signup' | 'verification'
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [registeredEmail, setRegisteredEmail] = useState('');

  // Synchronize dynamic Firebase credentials authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setIsVerified(currentUser.emailVerified);
        setRegisteredEmail(currentUser.email || '');
      } else {
        setUser(null);
        setIsVerified(false);
      }
      setCheckingAuth(false);
    });

    return () => unsubscribe();
  }, []);

  // Force recheck of active credentials from verification alert
  const refreshVerificationStatus = async () => {
    const currentUser = auth.currentUser;
    if (currentUser) {
      await currentUser.reload();
      setIsVerified(auth.currentUser?.emailVerified || false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setIsVerified(false);
    setAuthMode('login');
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#0a0a0c] flex items-center justify-center text-white" id="initial-loading-view">
        <div className="absolute top-[-100px] left-[-100px] w-[400px] h-[400px] bg-amber-900/20 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-100px] right-[-100px] w-[400px] h-[400px] bg-indigo-900/20 rounded-full blur-[120px] pointer-events-none" />
        <div className="flex flex-col items-center space-y-4 relative z-10 w-full px-4">
          <svg className="animate-spin h-12 w-12 text-amber-500" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <p className="text-sm font-medium tracking-wide text-amber-200/80 animate-pulse font-sans">
            Establishing secure connection...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div 
      id="root-viewport-container" 
      className="min-h-screen bg-[#0a0a0c] text-slate-200 flex items-center justify-center p-4 relative overflow-x-hidden select-none font-sans"
    >
      {/* Background Accents */}
      <div className="absolute top-[-100px] left-[-100px] w-[400px] h-[400px] bg-amber-900/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-100px] right-[-100px] w-[400px] h-[400px] bg-indigo-900/20 rounded-full blur-[120px] pointer-events-none" />
      
      {/* Dynamic Main Stage render */}
      <main className="w-full relative z-10 py-6 md:py-12 max-w-5xl">
        <AnimatePresence mode="wait">
          {user ? (
            /* User is Authenticated */
            !isVerified ? (
              /* Auth active, but email is NOT verified -> lockout dashboard */
              <motion.div
                key="email-needs-verification-view"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="w-full"
              >
                <EmailVerificationNotice 
                  email={registeredEmail}
                  onVerifiedSuccess={refreshVerificationStatus}
                />
              </motion.div>
            ) : (
              /* Auth active AND email is verified -> Dashboard access */
              <motion.div
                key="dashboard-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="w-full"
              >
                <Dashboard user={user} onLogout={handleLogout} />
              </motion.div>
            )
          ) : (
            /* User is Unauthenticated -> Show Glassmorphism Signup or Login Cards */
            <motion.div
              key="unauth-forms-container"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="w-full max-w-md mx-auto"
            >
              {/* Launcher banner logo */}
              <div className="flex items-center justify-center gap-3 mb-8 select-none">
                <div className="w-8 h-8 bg-gradient-to-tr from-amber-500 to-orange-600 rounded-lg shadow-lg shadow-orange-500/20 flex items-center justify-center">
                  <Flame className="w-5 h-5 text-white animate-pulse" />
                </div>
                <div className="text-left font-sans">
                  <h1 className="text-lg font-semibold tracking-tight text-white leading-none">
                    TAPTITAN <span className="text-xs uppercase text-amber-500 ml-1 tracking-widest font-bold">v1.2</span>
                  </h1>
                </div>
              </div>

              {/* Glassmorphic forms */}
              <GlassCard>
                {authMode === 'login' ? (
                  <LoginForm 
                    onSwitchToSignup={() => setAuthMode('signup')} 
                    onLoginTriggered={refreshVerificationStatus}
                  />
                ) : (
                  <SignupForm 
                    onSwitchToLogin={() => setAuthMode('login')} 
                    onSignupSuccess={(email) => {
                      setRegisteredEmail(email);
                      // Auth listener will naturally find user state loaded
                    }}
                  />
                )}
              </GlassCard>

              {/* Quick tip notice for Firebase Auth setup on first boot */}
              <div className="mt-8 p-4 bg-white/5 border border-white/10 rounded-2xl text-left text-xs text-slate-300 space-y-2">
                <p className="font-bold flex items-center gap-1.5 text-slate-200">
                  <ShieldCheck className="w-4 h-4 text-amber-500" />
                  <span>Developer Configuration Check</span>
                </p>
                <p className="leading-relaxed">
                  Make sure to accept the Terms in the AI Studio popup. Also, you must go to the 
                  <a 
                    href="https://console.firebase.google.com" 
                    target="_blank" 
                    rel="noreferrer" 
                    className="text-amber-500 hover:text-amber-400 font-semibold underline underline-offset-2 ml-1"
                  >
                    Firebase Console
                  </a>, select your project, go to **Authentication** &gt; **Sign-in method**, and enable the **Email/Password** provider!
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
