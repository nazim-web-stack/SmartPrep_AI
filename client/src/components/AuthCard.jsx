import React, { useState } from 'react';

/**
 * SmartPrep AI - Enterprise Real Commercial Authentication Component
 * - 100% authentic production login against MongoDB Atlas
 * - Rejects non-existent email addresses firmly
 * - Real-time DNS MX lookup prevents registration with fake/non-existent domains
 * - 6-Digit Email Verification Code (OTP) flow
 * - Clean SaaS design without technical badges or mock shortcuts
 */
export default function AuthCard({ isDark, curLang, onLoginSuccess, onBackToLanding }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  
  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Register State (Step 1: Details, Step 2: 6-Digit OTP Verification)
  const [regStep, setRegStep] = useState(1); // 1 = Details, 2 = OTP Verification
  const [regName, setRegName] = useState('');
  const [regRestaurant, setRegRestaurant] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regRole, setRegRole] = useState('Operations Manager');
  const [regCity, setRegCity] = useState('Sahiwal');
  
  // OTP Verification State
  const [verificationId, setVerificationId] = useState('');
  const [otpCode, setOtpCode] = useState('');
    const [regError, setRegError] = useState('');
  const [regSuccessMsg, setRegSuccessMsg] = useState('');
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);

  // 1. Submit Real Login
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');

    const cleanEmail = loginEmail.trim();
    if (!cleanEmail || !loginPassword) {
      setLoginError('Please enter both your email address and password.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setLoginError('Please enter a valid email address format.');
      return;
    }

    setIsLoggingIn(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password: loginPassword })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setLoginError(data.message || 'Invalid email or password.');
        setIsLoggingIn(false);
        return;
      }

      // Success: Save token & user to localStorage
      localStorage.setItem('smartprep_token', data.token);
      localStorage.setItem('smartprep_user', JSON.stringify(data.user));
      onLoginSuccess(data.user, data.token);
    } catch (err) {
      console.error('Login network error:', err);
      setLoginError('Could not reach the server. Please check your network connection.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // 2. Step 1: Send OTP & Verify Domain Existence
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setRegError('');

    if (!regName.trim() || !regEmail.trim() || !regPassword || !regRestaurant.trim()) {
      setRegError('Please fill out all required fields.');
      return;
    }

    if (regPassword.length < 6) {
      setRegError('Password must be at least 6 characters long.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(regEmail.trim())) {
      setRegError('Please enter a valid email address.');
      return;
    }

    setIsSubmittingReg(true);
    try {
      // Calls server to verify DNS MX and send OTP
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail.trim() })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setRegError(data.message || 'Could not verify email address.');
        setIsSubmittingReg(false);
        return;
      }

      // Transition to Step 2 (Enter OTP)
      setVerificationId(data.verificationId);
      // Code dispatched to real inbox
      setRegSuccessMsg(`Verification code sent to ${regEmail.trim()}`);
      setRegStep(2);
    } catch (err) {
      console.error('OTP request error:', err);
      setRegError('Server error while verifying email domain. Please try again.');
    } finally {
      setIsSubmittingReg(false);
    }
  };

  // 3. Step 2: Verify 6-Digit OTP and Complete Registration in Atlas
  
  // Resend fresh OTP code
  const handleResendCode = async () => {
    setRegError('');
    setRegSuccessMsg('');
    setIsSubmittingReg(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail.trim() })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setRegError(data.message || 'Could not resend code.');
        setIsSubmittingReg(false);
        return;
      }
      setVerificationId(data.verificationId);
      setOtpCode('');
      setRegSuccessMsg('Fresh verification code dispatched!');
    } catch (err) {
      setRegError('Error resending code. Please try again.');
    } finally {
      setIsSubmittingReg(false);
    }
  };

  const handleVerifyOtpAndRegister = async (e) => {
    e.preventDefault();
    setRegError('');

    if (!otpCode || otpCode.trim().length !== 6) {
      setRegError('Please enter the 6-digit confirmation code.');
      return;
    }

    setIsSubmittingReg(true);
    try {
      const res = await fetch('/api/auth/register-with-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          verificationId,
          otpCode: otpCode.trim(),
          name: regName.trim(),
          email: regEmail.trim(),
          password: regPassword,
          role: regRole,
          restaurantName: regRestaurant.trim(),
          city: regCity.trim()
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setRegError(data.message || 'Incorrect or expired verification code.');
        setIsSubmittingReg(false);
        return;
      }

      // Registration & Verification Complete: Auto-login
      localStorage.setItem('smartprep_token', data.token);
      localStorage.setItem('smartprep_user', JSON.stringify(data.user));
      onLoginSuccess(data.user, data.token);
    } catch (err) {
      console.error('OTP verification error:', err);
      setRegError('Error during verification. Please try again.');
    } finally {
      setIsSubmittingReg(false);
    }
  };

  return (
    <div className={`min-h-screen py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center transition-colors ${
      isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* Back to Home Button */}
      <div className="w-full max-w-md mb-6 flex justify-start items-center">
        <button
          onClick={onBackToLanding}
          className={`text-sm font-semibold flex items-center space-x-1.5 transition ${
            isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span>←</span>
          <span>Back to Home</span>
        </button>
      </div>

      {/* Main Authentication Card */}
      <div className={`w-full max-w-md rounded-2xl shadow-xl border overflow-hidden transition-all ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        {/* Brand Header */}
        <div className={`p-6 sm:p-8 border-b text-center ${
          isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-100 bg-slate-50/60'
        }`}>
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-emerald-600 text-white text-2xl font-black mb-3 shadow-md shadow-emerald-600/30">
            🍳
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">
            SmartPrep<span className="text-emerald-500">.ai</span>
          </h2>
          <p className={`text-xs mt-1 font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Restaurant Demand Forecasting & Inventory Optimization
          </p>

          {/* Mode Switch Tabs (Sign In vs Create Account) */}
          <div className={`grid grid-cols-2 p-1 rounded-xl mt-6 border ${
            isDark ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-100 border-slate-200'
          }`}>
            <button
              type="button"
              onClick={() => { setMode('login'); setLoginError(''); }}
              className={`py-2 text-xs sm:text-sm font-bold rounded-lg transition-all ${
                mode === 'login'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setRegStep(1); setRegError(''); }}
              className={`py-2 text-xs sm:text-sm font-bold rounded-lg transition-all ${
                mode === 'register'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        {/* ============================================================== */}
        {/* TAB 1: REAL SIGN IN FORM                                       */}
        {/* ============================================================== */}
        {mode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="p-6 sm:p-8 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5 opacity-80">
                Email Address
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="e.g. manager@smartprep.com"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium outline-none transition focus:ring-2 focus:ring-emerald-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider opacity-80">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="text-xs text-emerald-500 hover:underline"
                >
                  {showLoginPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type={showLoginPassword ? 'text' : 'password'}
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium outline-none transition focus:ring-2 focus:ring-emerald-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            {/* Error Message Alert */}
            {loginError && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-start space-x-2">
                <span className="text-sm">⚠️</span>
                <span>{loginError}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md shadow-emerald-600/30 transition disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {isLoggingIn ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>

            <div className="text-center pt-2">
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('register'); setRegStep(1); }}
                  className="text-emerald-500 font-bold hover:underline ml-1"
                >
                  Create restaurant account
                </button>
              </p>
            </div>
          </form>
        )}

        {/* ============================================================== */}
        {/* TAB 2: REAL REGISTRATION WITH EMAIL VERIFICATION               */}
        {/* ============================================================== */}
        {mode === 'register' && regStep === 1 && (
          <form onSubmit={handleRequestOtp} className="p-6 sm:p-8 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-80">
                Full Name
              </label>
              <input
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="e.g. Nazim Ali"
                className={`w-full px-3.5 py-2 rounded-xl border text-sm font-medium outline-none transition focus:ring-2 focus:ring-emerald-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-80">
                Restaurant Name
              </label>
              <input
                type="text"
                required
                value={regRestaurant}
                onChange={(e) => setRegRestaurant(e.target.value)}
                placeholder="e.g. Al-Madina Pizza & Grill"
                className={`w-full px-3.5 py-2 rounded-xl border text-sm font-medium outline-none transition focus:ring-2 focus:ring-emerald-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-80">
                  Role
                </label>
                <select
                  value={regRole}
                  onChange={(e) => setRegRole(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none transition focus:ring-2 focus:ring-emerald-500 ${
                    isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                >
                  <option value="Operations Manager">Operations Manager</option>
                  <option value="Head Chef">Head Chef</option>
                  <option value="Kitchen Staff">Kitchen Staff</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-80">
                  City
                </label>
                <input
                  type="text"
                  value={regCity}
                  onChange={(e) => setRegCity(e.target.value)}
                  placeholder="Sahiwal"
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none transition focus:ring-2 focus:ring-emerald-500 ${
                    isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1 opacity-80">
                Work Email (Must be real)
              </label>
              <input
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="e.g. yourname@gmail.com"
                className={`w-full px-3.5 py-2 rounded-xl border text-sm font-medium outline-none transition focus:ring-2 focus:ring-emerald-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold uppercase tracking-wider opacity-80">
                  Password (min 6 characters)
                </label>
                <button
                  type="button"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                  className="text-xs text-emerald-500 hover:underline"
                >
                  {showRegPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type={showRegPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full px-3.5 py-2 rounded-xl border text-sm font-medium outline-none transition focus:ring-2 focus:ring-emerald-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>

            {/* Error Alert */}
            {regError && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-start space-x-2">
                <span className="text-sm">⚠️</span>
                <span>{regError}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmittingReg}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md shadow-emerald-600/30 transition disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {isSubmittingReg ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Verifying Email Domain...</span>
                </>
              ) : (
                <span>Continue & Verify Email</span>
              )}
            </button>

            <div className="text-center pt-1">
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-emerald-500 font-bold hover:underline ml-1"
                >
                  Sign in here
                </button>
              </p>
            </div>
          </form>
        )}

        {/* STEP 2: ENTER 6-DIGIT VERIFICATION CODE */}
        {mode === 'register' && regStep === 2 && (
          <form onSubmit={handleVerifyOtpAndRegister} className="p-6 sm:p-8 space-y-4">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center text-xl mx-auto font-bold border border-emerald-500/20">
                ✉️
              </div>
              <h3 className="text-base font-bold">Verify Your Email</h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                A 6-digit verification code has been dispatched to your real inbox:
              </p>
              <div className="font-semibold text-sm text-emerald-500">{regEmail}</div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-center opacity-80">
                Enter 6-Digit Code
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className={`w-full py-3 text-center tracking-[0.5em] font-mono text-xl font-bold rounded-xl border outline-none transition focus:ring-2 focus:ring-emerald-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-600' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-300'
                }`}
              />
            </div>

            {/* Error Alert */}
            {regError && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-start space-x-2">
                <span className="text-sm">⚠️</span>
                <span>{regError}</span>
              </div>
            )}

            {/* Confirm Button */}
            <button
              type="submit"
              disabled={isSubmittingReg || otpCode.length !== 6}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md shadow-emerald-600/30 transition disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {isSubmittingReg ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Activating Account...</span>
                </>
              ) : (
                <span>Confirm & Launch Workspace</span>
              )}
            </button>

            <div className="pt-2 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => { setRegStep(1); setRegError(''); }}
                className={`font-medium hover:underline ${isDark ? 'text-slate-400' : 'text-slate-600'}`}
              >
                ← Change Email
              </button>
              <button
                type="button"
                onClick={handleResendCode}
                className="font-bold text-emerald-500 hover:text-emerald-400 flex items-center space-x-1"
              >
                <span>🔄</span>
                <span>Resend Code</span>
              </button>
            </div>
          </form>
        )}

        {/* Clean Commercial Footer (All technical badges completely removed) */}
        <div className={`py-3 px-4 border-t text-center text-[11px] font-medium ${
          isDark ? 'border-slate-800/80 bg-slate-950/40 text-slate-500' : 'border-slate-100 bg-slate-50/60 text-slate-400'
        }`}>
          <span>© 2026 SmartPrep.ai • All rights reserved</span>
        </div>
      </div>
    </div>
  );
}
