import React, { useState, useEffect } from 'react';
import { sendEmailVerification, signOut } from 'firebase/auth';
import { motion } from 'motion/react';
import { Mail, RefreshCw, LogOut, CheckCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { auth } from '../firebase';
import GlassCard from './GlassCard';

interface EmailVerificationNoticeProps {
  email: string;
  onVerifiedSuccess: () => void;
}

export default function EmailVerificationNotice({ email, onVerifiedSuccess }: EmailVerificationNoticeProps) {
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Manage feedback resend cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldown]);

  // Synchronize and re-fetch Auth status from Firebase servers
  const handleCheckStatus = async () => {
    setChecking(true);
    setStatusMsg(null);
    try {
      const user = auth.currentUser;
      if (user) {
        // Force Firebase to reload profile details (including emailVerified token)
        await user.reload();
        
        if (auth.currentUser?.emailVerified) {
          setStatusMsg({
            text: 'Success! Your email has been verified. Welcome aboard!',
            type: 'success'
          });
          // Small delay before transition so they see the success state
          setTimeout(() => {
            onVerifiedSuccess();
          }, 1500);
        } else {
          setStatusMsg({
            text: 'Your email is not verified yet. Please click the link in the email sent to you, then try again.',
            type: 'error'
          });
        }
      } else {
        setStatusMsg({
          text: 'Auth session expired. Please sign in again.',
          type: 'error'
        });
      }
    } catch (err: any) {
      console.error(err);
      setStatusMsg({
        text: err.message || 'Failed to check verification status.',
        type: 'error'
      });
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setResending(true);
    setStatusMsg(null);
    try {
      const user = auth.currentUser;
      if (user) {
        await sendEmailVerification(user);
        setStatusMsg({
          text: 'A fresh verification email has been sent successfully.',
          type: 'success'
        });
        setCooldown(60); // 1 minute lock to prevent abuse
      } else {
        setStatusMsg({
          text: 'Auth session expired. Please sign in again.',
          type: 'error'
        });
      }
    } catch (err: any) {
      console.error(err);
      setStatusMsg({
        text: err.message || 'Failed to resend verification email.',
        type: 'error'
      });
    } finally {
      setResending(false);
    }
  };

  const handleSignOut = () => {
    signOut(auth);
  };

  return (
    <div className="w-full max-w-md mx-auto" id="verification-notice-view">
      <GlassCard className="text-center">
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 bg-amber-500/15 rounded-full flex items-center justify-center border border-amber-500/30 text-amber-500">
            <Mail className="w-8 h-8 animate-pulse" />
          </div>
        </div>

        <h2 className="text-2xl font-bold font-sans tracking-tight text-white mb-2">
          Verify Your Email
        </h2>
        
        <p className="text-sm text-slate-300 font-sans mb-6 text-center leading-relaxed">
          We have sent a verification link to your registered email:
          <br />
          <span className="font-bold text-amber-500 break-all select-all font-mono mt-1 block">
            {email}
          </span>
          <br />
          Please click that link to activate your account. You will not be able to access the gameplay dashboard or post scores on the leaderboard until you are verified.
        </p>

        {/* Dynamic State Alert */}
        {statusMsg && (
          <motion.div
            id="verification-status-alert"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-3.5 rounded-xl text-left text-xs flex gap-2.5 items-start mb-6 border ${
              statusMsg.type === 'success' 
                ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-200' 
                : statusMsg.type === 'error'
                ? 'bg-red-500/20 border-red-500/30 text-red-200'
                : 'bg-amber-500/20 border-amber-500/30 text-amber-200'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            )}
            <span>{statusMsg.text}</span>
          </motion.div>
        )}

        {/* Actions Array */}
        <div className="space-y-3">
          {/* Main Reload Verification */}
          <button
            onClick={handleCheckStatus}
            disabled={checking}
            className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 border border-white/10 text-white rounded-xl py-3 text-sm font-semibold tracking-wide flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-lg shadow-amber-500/10"
          >
            {checking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Checking your email status...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>I Verified My Email</span>
              </>
            )}
          </button>

          <div className="grid grid-cols-2 gap-3 text-xs font-semibold">
            {/* Secondary Resend */}
            <button
              onClick={handleResend}
              disabled={resending || cooldown > 0}
              className="py-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-slate-200 transition disabled:opacity-50 disabled:hover:bg-transparent cursor-pointer"
            >
              {cooldown > 0 ? (
                `Resend in ${cooldown}s`
              ) : resending ? (
                'Sending Link...'
              ) : (
                'Resend Verification'
              )}
            </button>

            {/* Logout */}
            <button
              onClick={handleSignOut}
              className="py-2.5 rounded-xl border border-white/10 hover:bg-red-500/10 hover:border-red-500/20 text-red-300 transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
