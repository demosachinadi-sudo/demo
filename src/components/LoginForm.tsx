import React, { useState } from 'react';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, AlertCircle, Loader2, KeyRound, CheckCircle } from 'lucide-react';
import { auth } from '../firebase';

interface LoginFormProps {
  onSwitchToSignup: () => void;
  onLoginTriggered?: () => void;
}

export default function LoginForm({ onSwitchToSignup, onLoginTriggered }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // Forgot password flow
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      // Parent components onAuthStateChanged handles routing/email verification checks
      if (onLoginTriggered) {
        onLoginTriggered();
      }
    } catch (authError: any) {
      console.error(authError);
      let friendlyMessage = 'Credentials invalid. Please check your email and password.';
      
      switch (authError.code) {
        case 'auth/user-not-found':
          friendlyMessage = 'No account found with this email. Please sign up first.';
          break;
        case 'auth/wrong-password':
          friendlyMessage = 'Incorrect password. Please try again.';
          break;
        case 'auth/invalid-credential':
          friendlyMessage = 'Invalid credentials. Please verify your email and password.';
          break;
        case 'auth/user-disabled':
          friendlyMessage = 'This account has been deactivated.';
          break;
        case 'auth/too-many-requests':
          friendlyMessage = 'Too many failed login attempts. Account access has been locked temporarily.';
          break;
        default:
          if (authError.message) {
            friendlyMessage = authError.message;
          }
      }
      setErrorMsg(friendlyMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setErrorMsg('Please enter a valid email address to request a reset.');
      return;
    }

    setResetLoading(true);

    try {
      await sendPasswordResetEmail(auth, email.trim());
      setResetEmailSent(true);
    } catch (resetError: any) {
      console.error(resetError);
      setErrorMsg(resetError.message || 'Failed to send password-reset instructions.');
    } finally {
      setResetLoading(false);
    }
  };

  if (isForgotPassword) {
    return (
      <div id="forgot-password-container" className="flex flex-col text-left">
        <div className="text-center mb-6">
          <h2 className="text-2xl md:text-3xl font-sans font-bold tracking-tight text-white mb-1">
            Reset Password
          </h2>
          <p className="text-sm text-slate-300 font-sans">
            Enter your email to receive recovery instructions
          </p>
        </div>

        <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
          <AnimatePresence mode="wait">
            {errorMsg && (
              <motion.div
                id="reset-error-alert"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-200 text-xs"
              >
                <AlertCircle className="shrink-0 w-4 h-4 text-red-400" />
                <span>{errorMsg}</span>
              </motion.div>
            )}

            {resetEmailSent && (
              <motion.div
                id="reset-success-alert"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="flex items-start gap-2 p-3 bg-emerald-500/20 border border-emerald-500/30 rounded-lg text-emerald-200 text-xs"
              >
                <CheckCircle className="shrink-0 w-4 h-4 text-emerald-400 mt-0.5" />
                <div>
                  <p className="font-bold mb-0.5">Instructions Sent!</p>
                  <p>Check your email inbox for a link to reset your account password.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {!resetEmailSent && (
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Registered Email Address"
                className="w-full bg-black/40 border border-white/10 focus:border-amber-500 rounded-xl py-2.5 pl-11 pr-4 text-sm text-white placeholder-slate-400 outline-none transition"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={resetLoading || resetEmailSent}
            className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 border border-white/10 text-white rounded-xl py-3 text-sm font-semibold tracking-wide shadow-lg shadow-amber-500/10 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
          >
            {resetLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Sending email...</span>
              </>
            ) : (
              <>
                <KeyRound className="w-4 h-4 text-white" />
                <span>Send Reset Link</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center text-xs">
          <button
            type="button"
            onClick={() => {
              setIsForgotPassword(false);
              setResetEmailSent(false);
              setErrorMsg(null);
            }}
            className="text-amber-500 hover:text-amber-400 font-semibold underline underline-offset-2 transition"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="login-form-container" className="flex flex-col text-left">
      <div className="text-center mb-6">
        <h2 className="text-2xl md:text-3xl font-sans font-bold tracking-tight text-white mb-1">
          Welcome Back
        </h2>
        <p className="text-sm text-slate-300 font-sans">
          Log in to access your dashboard & tap contest
        </p>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        {/* Error Alert Display */}
        <AnimatePresence mode="wait">
          {errorMsg && (
            <motion.div
              id="login-error-alert"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-200 text-xs"
            >
              <AlertCircle className="shrink-0 w-4 h-4 text-red-400" />
              <span>{errorMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Email */}
        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Registered Email"
            className="w-full bg-black/40 border border-white/10 focus:border-amber-500 rounded-xl py-2.5 pl-11 pr-4 text-sm text-white placeholder-slate-400 outline-none transition"
          />
        </div>

        {/* Password */}
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Account Password"
            className="w-full bg-black/40 border border-white/10 focus:border-amber-500 rounded-xl py-2.5 pl-11 pr-4 text-sm text-white placeholder-slate-400 outline-none transition"
          />
        </div>

        {/* Forgot password trigger */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setIsForgotPassword(true);
              setErrorMsg(null);
            }}
            className="text-xs text-amber-500 hover:text-amber-400 font-semibold transition underline decoration-dotted underline-offset-2"
          >
            Forgot Password?
          </button>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 border border-white/10 text-white rounded-xl py-3 text-sm font-semibold tracking-wide shadow-lg shadow-amber-500/10 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer mt-4"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-white" />
              <span>Logging in securely...</span>
            </>
          ) : (
            <span>Log In</span>
          )}
        </button>
      </form>

      {/* Footer link to Sign up */}
      <div className="mt-6 text-center text-xs text-slate-300">
        <span>New to the contest? </span>
        <button
          type="button"
          onClick={onSwitchToSignup}
          className="text-amber-500 hover:text-amber-400 font-semibold underline underline-offset-2 transition"
        >
          Create Account
        </button>
      </div>
    </div>
  );
}
