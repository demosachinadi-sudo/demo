import React, { useState, useRef } from 'react';
import { 
  createUserWithEmailAndPassword, 
  sendEmailVerification 
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, Mail, Lock, Phone, Camera, Upload, AlertCircle, CheckCircle2, Loader2, ArrowRight
} from 'lucide-react';
import { auth, db, handleFirestoreError } from '../firebase';
import { OperationType } from '../types';
import { AVATAR_PRESETS } from '../avatars';
import { resizeAndCompressImage, formatPhoneNumber } from '../utils';

interface SignupFormProps {
  onSwitchToLogin: () => void;
  onSignupSuccess: (email: string) => void;
}

export default function SignupForm({ onSwitchToLogin, onSignupSuccess }: SignupFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Profile picture selection state
  const [picSource, setPicSource] = useState<'preset' | 'upload'>('preset');
  const [selectedPresetId, setSelectedPresetId] = useState(AVATAR_PRESETS[0].id);
  const [uploadedBase64, setUploadedBase64] = useState<string | null>(null);
  const [uploadFileName, setUploadFileName] = useState('');
  
  // Status states
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle phone entry change
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhone(formatPhoneNumber(e.target.value));
  };

  // Handle custom file upload and Canvas downsizing
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }

    try {
      setErrorMsg(null);
      setUploadFileName(file.name);
      
      // Perform on-screen browser Canvas downsizing
      const base64Merged = await resizeAndCompressImage(file);
      setUploadedBase64(base64Merged);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to process custom image. Please try again or select a preset avatar.');
    }
  };

  // Validate fields ahead of API submit
  const validateForm = (): boolean => {
    if (!name.trim()) {
      setErrorMsg('Please enter your name.');
      return false;
    }
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setErrorMsg('Please enter a valid email address.');
      return false;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setErrorMsg('Please enter a 10-digit phone number.');
      return false;
    }
    if (password.length < 6) {
      setErrorMsg('Password should be at least 6 characters long.');
      return false;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return false;
    }
    if (picSource === 'upload' && !uploadedBase64) {
      setErrorMsg('Please upload a profile photo or choose a preset avatar.');
      return false;
    }
    return true;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!validateForm()) return;

    setLoading(true);

    // Formulate final photoURL path (either Base64 string from direct upload or selected Preset metadata)
    const finalPhotoURL = picSource === 'preset'
      ? (AVATAR_PRESETS.find(p => p.id === selectedPresetId)?.svgData || AVATAR_PRESETS[0].svgData)
      : (uploadedBase64 as string);

    try {
      // 1. Create native sign in credential
      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const user = userCredential.user;

      if (!user) {
        throw new Error('Authentication user account could not be initialized.');
      }

      // 2. Submit verify email immediately
      await sendEmailVerification(user);

      // 3. Write User document on Firestore - Users collection
      const userDocPath = `users/${user.uid}`;
      try {
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone,
          photoURL: finalPhotoURL,
          createdAt: serverTimestamp(),
          bestScore: 0
        });
      } catch (firestoreError) {
        handleFirestoreError(firestoreError, OperationType.CREATE, userDocPath);
      }

      // 4. Delegate success visual notice
      onSignupSuccess(email.trim());
    } catch (authError: any) {
      console.error(authError);
      let friendlyMessage = 'Failed to create your account. Please try again.';
      if (authError.code === 'auth/email-already-in-use') {
        friendlyMessage = 'This email address is already associated with an account.';
      } else if (authError.code === 'auth/invalid-email') {
        friendlyMessage = 'The email address entered is invalid.';
      } else if (authError.code === 'auth/weak-password') {
        friendlyMessage = 'Selected password is too weak. Please choose a harder password.';
      } else if (authError.message) {
        friendlyMessage = authError.message;
      }
      setErrorMsg(friendlyMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="signup-form-container" className="flex flex-col">
      <div className="text-center mb-6">
        <h2 className="text-2xl md:text-3xl font-sans font-bold tracking-tight text-white mb-1">
          Create Account
        </h2>
        <p className="text-sm text-slate-300 font-sans">
          Register to begin tracking your speed scores
        </p>
      </div>

      <form onSubmit={handleRegister} className="space-y-4">
        {/* Error Alert Display */}
        <AnimatePresence mode="wait">
          {errorMsg && (
            <motion.div
              id="signup-error-alert"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-200 text-xs text-left"
            >
              <AlertCircle className="shrink-0 w-4 h-4 text-red-400" />
              <span>{errorMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Profile Picture Config Box */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-3 md:p-4 space-y-3">
          <label className="block text-xs font-medium text-slate-300 uppercase tracking-widest text-left">
            Choose Profile Picture
          </label>
          
          <div className="flex gap-2 p-0.5 bg-black/20 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setPicSource('preset')}
              className={`flex-1 py-1.5 rounded-md font-medium transition ${picSource === 'preset' ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Preset Avatar
            </button>
            <button
              type="button"
              onClick={() => setPicSource('upload')}
              className={`flex-1 py-1.5 rounded-md font-medium transition ${picSource === 'upload' ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Upload Image
            </button>
          </div>

          {picSource === 'preset' ? (
            <div className="grid grid-cols-6 gap-2 pt-1">
              {AVATAR_PRESETS.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedPresetId(preset.id)}
                    className={`
                      relative p-1 rounded-full aspect-square flex items-center justify-center transition
                      border-2 ${isSelected ? 'border-amber-500 bg-amber-500/20' : 'border-transparent bg-white/5 hover:bg-white/10'}
                    `}
                    title={preset.name}
                  >
                    <img 
                      src={preset.svgData} 
                      alt={preset.name} 
                      className="w-10 h-10 select-none pointer-events-none" 
                      referrerPolicy="no-referrer"
                    />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-12 h-12 rounded-full border border-dashed border-white/30 flex items-center justify-center bg-white/5 hover:bg-white/10 transition shrink-0 group relative overflow-hidden"
              >
                {uploadedBase64 ? (
                  <img 
                    src={uploadedBase64} 
                    alt="Uploaded preview" 
                    className="w-full h-full object-cover" 
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <Camera className="w-5 h-5 text-slate-400 group-hover:text-white transition" />
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                  <Upload className="w-4 h-4 text-white" />
                </div>
              </button>
              
              <div className="flex-1 text-left space-y-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 text-xs bg-white/10 hover:bg-white/20 text-white rounded font-medium border border-white/10 transition"
                >
                  Locate Image File
                </button>
                <p className="text-[10px] text-slate-400 truncate">
                  {uploadFileName || 'No file selected (Standard format).'}
                </p>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/*"
                  className="hidden"
                />
              </div>
            </div>
          )}
        </div>

        {/* Inputs */}
        <div className="space-y-3 text-left">
          {/* Name */}
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
              className="w-full bg-black/40 border border-white/10 focus:border-amber-500 rounded-xl py-2.5 pl-11 pr-4 text-sm text-white placeholder-slate-400 outline-none transition"
            />
          </div>

          {/* Email */}
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full bg-black/40 border border-white/10 focus:border-amber-500 rounded-xl py-2.5 pl-11 pr-4 text-sm text-white placeholder-slate-400 outline-none transition"
            />
          </div>

          {/* Phone */}
          <div className="relative">
            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
            <input
              type="tel"
              required
              value={phone}
              onChange={handlePhoneChange}
              placeholder="Phone number, eg: (555) 123-4567"
              className="w-full bg-black/40 border border-white/10 focus:border-amber-500 rounded-xl py-2.5 pl-11 pr-4 text-sm text-white placeholder-slate-400 outline-none transition"
            />
          </div>

          {/* Password Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Password */}
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full bg-black/40 border border-white/10 focus:border-amber-500 rounded-xl py-2.5 pl-11 pr-4 text-sm text-white placeholder-slate-400 outline-none transition"
              />
            </div>

            {/* Confirm Password */}
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                className="w-full bg-black/40 border border-white/10 focus:border-amber-500 rounded-xl py-2.5 pl-11 pr-4 text-sm text-white placeholder-slate-400 outline-none transition"
              />
            </div>
          </div>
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
              <span>Verifying and creating...</span>
            </>
          ) : (
            <>
              <span>Sign Up & Verify</span>
              <ArrowRight className="w-4 h-4 text-white" />
            </>
          )}
        </button>
      </form>

      {/* Footer link to login */}
      <div className="mt-6 text-center text-xs text-slate-300">
        <span>Already have an account? </span>
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="text-amber-500 hover:text-amber-400 font-semibold underline underline-offset-2 transition"
        >
          Log In
        </button>
      </div>
    </div>
  );
}
