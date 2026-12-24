import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { UserProfile } from '../types';
import {
  Sparkles,
  X,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  KeyRound,
  Check,
} from 'lucide-react';

interface AuthModalProps {
  onOnboardingComplete?: (profileData: Partial<UserProfile>) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onOnboardingComplete }) => {
  const {
    user,
    showAuthModal,
    openAuthModal,
    closeAuthModal,
    authModalTab,
    setAuthModalTab,
    modalPrompt,
    login,
    register,
    requestPasswordReset,
    resetPassword,
  } = useAuth();

  // Login Form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register Form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Forgot Password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showResetForm, setShowResetForm] = useState(false);

  // Onboarding state
  const [onboardGender, setOnboardGender] = useState("Women's");
  const [onboardBodyType, setOnboardBodyType] = useState('Hourglass / Standard');
  const [onboardColors, setOnboardColors] = useState<string[]>(['Emerald', 'Cream', 'Black']);
  const [onboardStyles, setOnboardStyles] = useState<string[]>(['Smart Casual', 'Minimalist Chic']);

  // Universal Form UI state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Detect password reset link (?resetToken=...) on mount, open reset form, and strip token from URL history
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlResetToken = params.get('resetToken');
    if (urlResetToken && urlResetToken.trim()) {
      setResetToken(urlResetToken.trim());
      setShowResetForm(true);
      openAuthModal('forgot');
      params.delete('resetToken');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }
  }, []);

  // Reset all auth forms on tab switch, modal open, or user change/logout
  useEffect(() => {
    setLoginEmail('');
    setLoginPassword('');
    setRememberMe(true);
    setShowLoginPassword(false);

    setRegName('');
    setRegEmail('');
    setRegPassword('');
    setRegConfirmPassword('');
    setTermsAccepted(false);
    setShowRegPassword(false);

    setForgotEmail('');
    if (authModalTab !== 'forgot') {
      setResetToken('');
      setNewPassword('');
      setShowResetForm(false);
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setIsLoading(false);
  }, [authModalTab, showAuthModal, user]);

  if (!showAuthModal) return null;

  // Password strength check
  const isPasswordStrong = regPassword.length >= 8;
  const passwordsMatch = regPassword === regConfirmPassword && regConfirmPassword.length > 0;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!loginEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (!loginPassword) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setIsLoading(true);
    const res = await login(loginEmail, loginPassword, rememberMe);
    setIsLoading(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Incorrect email or password.');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!regName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    if (!regEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (regPassword.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    if (!termsAccepted) {
      setErrorMsg('Please accept the Terms & Privacy Policy to create an account.');
      return;
    }

    setIsLoading(true);
    const res = await register(regName, regEmail, regPassword, regConfirmPassword, termsAccepted);
    setIsLoading(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Something went wrong. Please try again.');
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!forgotEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    const res = await requestPasswordReset(forgotEmail);
    setIsLoading(false);

    if (res.success && res.emailConfigured) {
      setSuccessMsg(res.message || 'If an account exists with this email, password reset instructions have been sent.');
    } else {
      setErrorMsg(
        res.error ||
          'Password reset email delivery is not configured yet. Please configure SMTP or Resend credentials.'
      );
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!resetToken) {
      setErrorMsg('Reset token is required.');
      return;
    }

    if (!newPassword || newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters long.');
      return;
    }

    setIsLoading(true);
    const res = await resetPassword(resetToken, newPassword);
    setIsLoading(false);

    if (res.success) {
      setSuccessMsg('Your password has been reset successfully! Redirecting to login...');
      setTimeout(() => {
        setShowResetForm(false);
        setAuthModalTab('login');
      }, 1500);
    } else {
      setErrorMsg(res.error || 'Failed to reset password.');
    }
  };

  const handleFinishOnboarding = (skip: boolean = false) => {
    if (!skip && onOnboardingComplete) {
      onOnboardingComplete({
        gender: onboardGender,
        bodyType: onboardBodyType,
        favoriteColors: onboardColors,
        preferredStyles: onboardStyles,
      });
    }
    closeAuthModal();
  };

  const COLOR_OPTIONS = ['Emerald', 'Burgundy', 'Cream', 'Black', 'Navy', 'Camel', 'Pastel Pink', 'Olive', 'Gold'];
  const STYLE_OPTIONS = ['Smart Casual', 'Minimalist Chic', 'Old Money', 'Streetwear', 'Bohemian', 'Gala / Glamour', 'Athleisure'];

  const toggleOnboardColor = (c: string) => {
    setOnboardColors((prev) => (prev.includes(c) ? prev.filter((item) => item !== c) : [...prev, c]));
  };

  const toggleOnboardStyle = (s: string) => {
    setOnboardStyles((prev) => (prev.includes(s) ? prev.filter((item) => item !== s) : [...prev, s]));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="StyleAI Authentication"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231F1D]/65 backdrop-blur-xs p-3 sm:p-4 animate-fadeIn"
    >
      <div className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto scrollbar-thin bg-white border border-[#E5DACB] rounded-3xl shadow-2xl text-[#231F1D] p-6 sm:p-8">
        {/* Close Button (if not strictly in onboarding) */}
        {authModalTab !== 'onboarding' && (
          <button
            type="button"
            onClick={closeAuthModal}
            className="absolute top-4 right-4 p-2 rounded-full bg-[#FAF7F2] hover:bg-[#F3EDE4] text-[#6E655E] hover:text-[#231F1D] border border-[#EBE3D7] transition-colors z-20"
            aria-label="Close modal"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        )}

        {/* Branding Header */}
        <div className="text-center space-y-2 mb-6">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#231F1D] text-[#E5D1A8] shadow-xs mb-1">
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 className="text-2xl font-serif font-semibold text-[#231F1D] tracking-tight">
            Style<span className="text-[#7A3646]">AI</span>
          </h2>
          <p className="text-xs text-[#6E655E]">Your Personal AI Stylist</p>

          {/* Modal Prompt Context Badge */}
          {modalPrompt && (
            <div className="mt-2.5 p-2.5 rounded-xl bg-[#F6E9EC] border border-[#EBC7CF] text-[#7A3646] text-xs flex items-center justify-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#9E5263]" />
              <span className="font-medium">{modalPrompt}</span>
            </div>
          )}
        </div>

        {/* Dynamic Alerts */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-[#FDF2F4] border border-[#EBC7CF] text-[#7A2E3A] text-xs flex items-start gap-2 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-[#9E5263] shrink-0 mt-0.5" />
            <span className="leading-snug">{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-[#EFF7F2] border border-[#CBE4D5] text-[#24593B] text-xs flex items-start gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-[#2F7A50] shrink-0 mt-0.5" />
            <span className="leading-snug">{successMsg}</span>
          </div>
        )}

        {/* ==================== TAB 1: LOGIN ==================== */}
        {authModalTab === 'login' && (
          <div className="space-y-5 animate-fadeIn">
            <div className="text-center">
              <h3 className="text-lg font-serif font-semibold text-[#231F1D]">Welcome Back</h3>
              <p className="text-xs text-[#6E655E] mt-0.5">Your personal wardrobe and curated looks await.</p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#362F2B] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#8C8178]" />
                  <span>Email Address</span>
                </label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="your.name@example.com"
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D4C4] focus:border-[#7A3646] focus:ring-2 focus:ring-[#7A3646]/15 text-xs text-[#231F1D] placeholder-[#8C8178] outline-none transition-all"
                  required
                />
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#362F2B] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#8C8178]" />
                    <span>Password</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setAuthModalTab('forgot')}
                    className="text-[11px] font-medium text-[#7A3646] hover:text-[#231F1D] underline underline-offset-2"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D4C4] focus:border-[#7A3646] focus:ring-2 focus:ring-[#7A3646]/15 text-xs text-[#231F1D] placeholder-[#8C8178] outline-none transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-2.5 text-[#6E655E] hover:text-[#231F1D]"
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center gap-2 pt-0.5">
                <input
                  type="checkbox"
                  id="rememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#D4C6B4] accent-[#7A3646] cursor-pointer"
                />
                <label htmlFor="rememberMe" className="text-xs text-[#59514B] cursor-pointer">
                  Remember me on this device
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-xs shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-[#FAF7F2] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Sign In to StyleAI</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>

            {/* Switch to Register */}
            <div className="pt-3.5 border-t border-[#EBE3D7] text-center">
              <p className="text-xs text-[#6E655E]">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => setAuthModalTab('signup')}
                  className="font-semibold text-[#7A3646] hover:text-[#231F1D] underline underline-offset-2"
                >
                  Create One Free
                </button>
              </p>
            </div>
          </div>
        )}

        {/* ==================== TAB 2: SIGN UP ==================== */}
        {authModalTab === 'signup' && (
          <div className="space-y-5 animate-fadeIn">
            <div className="text-center">
              <h3 className="text-lg font-serif font-semibold text-[#231F1D]">Create Account</h3>
              <p className="text-xs text-[#6E655E] mt-0.5">Discover looks tailored specifically for you.</p>
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              {/* Full Name */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#362F2B] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#8C8178]" />
                  <span>Full Name</span>
                </label>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D4C4] focus:border-[#7A3646] focus:ring-2 focus:ring-[#7A3646]/15 text-xs text-[#231F1D] placeholder-[#8C8178] outline-none transition-all"
                  required
                />
              </div>

              {/* Email */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#362F2B] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#8C8178]" />
                  <span>Email Address</span>
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D4C4] focus:border-[#7A3646] focus:ring-2 focus:ring-[#7A3646]/15 text-xs text-[#231F1D] placeholder-[#8C8178] outline-none transition-all"
                  required
                />
              </div>

              {/* Password */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#362F2B] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#8C8178]" />
                  <span>Password</span>
                </label>
                <div className="relative">
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#FAF7F2] border text-xs text-[#231F1D] placeholder-[#8C8178] outline-none transition-all ${
                      regPassword && !isPasswordStrong
                        ? 'border-[#C25D70] focus:ring-2 focus:ring-[#C25D70]/20'
                        : 'border-[#E0D4C4] focus:border-[#7A3646] focus:ring-2 focus:ring-[#7A3646]/15'
                    }`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="absolute right-3 top-2.5 text-[#6E655E] hover:text-[#231F1D]"
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                  >
                    {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#362F2B] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#8C8178]" />
                  <span>Confirm Password</span>
                </label>
                <input
                  type="password"
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border text-xs text-[#231F1D] placeholder-[#8C8178] outline-none transition-all ${
                    regConfirmPassword && !passwordsMatch
                      ? 'border-[#C25D70] focus:ring-2 focus:ring-[#C25D70]/20'
                      : 'border-[#E0D4C4] focus:border-[#7A3646] focus:ring-2 focus:ring-[#7A3646]/15'
                  }`}
                  required
                />
              </div>

              {/* Terms Checkbox */}
              <div className="flex items-start gap-2 pt-0.5">
                <input
                  type="checkbox"
                  id="terms"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-[#D4C6B4] accent-[#7A3646] cursor-pointer"
                />
                <label htmlFor="terms" className="text-[11px] text-[#59514B] cursor-pointer leading-snug">
                  I agree to the <span className="text-[#231F1D] font-medium underline">Terms of Service</span> and{' '}
                  <span className="text-[#231F1D] font-medium underline">Privacy Policy</span>.
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-xs shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-[#FAF7F2] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Create StyleAI Account</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>

            {/* Switch to Login */}
            <div className="pt-3.5 border-t border-[#EBE3D7] text-center">
              <p className="text-xs text-[#6E655E]">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setAuthModalTab('login')}
                  className="font-semibold text-[#7A3646] hover:text-[#231F1D] underline underline-offset-2"
                >
                  Sign In
                </button>
              </p>
            </div>
          </div>
        )}

        {/* ==================== TAB 3: FORGOT PASSWORD ==================== */}
        {authModalTab === 'forgot' && (
          <div className="space-y-5 animate-fadeIn">
            <div className="text-center">
              <h3 className="text-lg font-serif font-semibold text-[#231F1D]">Reset Password</h3>
              <p className="text-xs text-[#6E655E] mt-0.5 leading-relaxed">
                Enter your email address and we&apos;ll send instructions to reset your password.
              </p>
            </div>

            {!showResetForm ? (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#362F2B] flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#8C8178]" />
                    <span>Email Address</span>
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="your.name@example.com"
                    autoComplete="email"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E0D4C4] focus:border-[#7A3646] focus:ring-2 focus:ring-[#7A3646]/15 text-xs text-[#231F1D] placeholder-[#8C8178] outline-none transition-all"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 rounded-xl bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-xs shadow-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-[#FAF7F2] border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>Send Password Reset Link</span>
                  )}
                </button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setSuccessMsg(null);
                      setShowResetForm(true);
                    }}
                    className="text-[11px] font-medium text-[#7A3646] hover:text-[#231F1D] underline underline-offset-2"
                  >
                    Already have a reset token?
                  </button>
                </div>
              </form>
            ) : (
              /* Quick Reset Form when token is available */
              <form onSubmit={handleResetPasswordSubmit} className="space-y-4 bg-[#FAF7F2] p-4 rounded-2xl border border-[#E5DACB]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#7A3646] uppercase tracking-wider">
                  <KeyRound className="w-4 h-4" />
                  <span>Set New Password</span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#59514B]">Reset Token</label>
                  <input
                    type="text"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste your reset token"
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E0D4C4] focus:border-[#7A3646] font-mono text-xs text-[#231F1D] outline-none"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#59514B]">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#E0D4C4] focus:border-[#7A3646] text-xs text-[#231F1D] outline-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 rounded-xl bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-xs transition-colors disabled:opacity-50"
                >
                  Update Password
                </button>
              </form>
            )}

            <div className="pt-3.5 border-t border-[#EBE3D7] text-center">
              <button
                type="button"
                onClick={() => setAuthModalTab('login')}
                className="text-xs font-semibold text-[#6E655E] hover:text-[#231F1D] underline underline-offset-2"
              >
                Return to Login
              </button>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: FIRST-TIME ONBOARDING ==================== */}
        {authModalTab === 'onboarding' && (
          <div className="space-y-5 animate-fadeIn">
            <div className="text-center space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9E5263]">
                Welcome Onboard
              </p>
              <h3 className="text-xl font-serif font-semibold text-[#231F1D]">
                Personalize Your AI Stylist
              </h3>
              <p className="text-xs text-[#6E655E] leading-relaxed">
                Set your initial preferences so StyleAI can craft tailored outfits right away.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              {/* Gender Preference */}
              <div className="space-y-2">
                <label className="font-semibold text-[#362F2B]">Default Style Target</label>
                <div className="grid grid-cols-3 gap-2">
                  {["Women's", "Men's", 'Unisex / Both'].map((g) => {
                    const isSel = onboardGender === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        aria-pressed={isSel}
                        onClick={() => setOnboardGender(g)}
                        className={`py-2 px-2 rounded-xl text-[11px] border transition-all ${
                          isSel
                            ? 'bg-[#231F1D] text-[#FAF7F2] border-[#231F1D] font-semibold shadow-xs'
                            : 'bg-[#FAF7F2] text-[#59514B] border-[#E0D4C4] hover:border-[#9E5263] hover:text-[#231F1D]'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preferred Styles */}
              <div className="space-y-2">
                <label className="font-semibold text-[#362F2B]">Style Vibes You Love</label>
                <div className="flex flex-wrap gap-1.5">
                  {STYLE_OPTIONS.map((st) => {
                    const isSel = onboardStyles.includes(st);
                    return (
                      <button
                        key={st}
                        type="button"
                        aria-pressed={isSel}
                        onClick={() => toggleOnboardStyle(st)}
                        className={`py-1.5 px-3 rounded-full text-[11px] border transition-all inline-flex items-center gap-1 ${
                          isSel
                            ? 'bg-[#7A3646] text-[#FAF7F2] border-[#7A3646] font-semibold'
                            : 'bg-[#FAF7F2] text-[#59514B] border-[#E0D4C4] hover:border-[#9E5263]'
                        }`}
                      >
                        {isSel && <Check className="w-3 h-3 text-[#E5D1A8]" />}
                        <span>{st}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Favorite Colors */}
              <div className="space-y-2">
                <label className="font-semibold text-[#362F2B]">Favorite Color Tones</label>
                <div className="flex flex-wrap gap-1.5">
                  {COLOR_OPTIONS.map((c) => {
                    const isSel = onboardColors.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={isSel}
                        onClick={() => toggleOnboardColor(c)}
                        className={`py-1.5 px-3 rounded-full text-[11px] border transition-all inline-flex items-center gap-1 ${
                          isSel
                            ? 'bg-[#231F1D] text-[#FAF7F2] border-[#231F1D] font-semibold'
                            : 'bg-[#FAF7F2] text-[#59514B] border-[#E0D4C4] hover:border-[#9E5263]'
                        }`}
                      >
                        {isSel && <Check className="w-3 h-3 text-[#E5D1A8]" />}
                        <span>{c}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3.5 border-t border-[#EBE3D7] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleFinishOnboarding(true)}
                className="px-4 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#F3EDE4] text-[#59514B] hover:text-[#231F1D] border border-[#E0D4C4] font-semibold text-xs transition-colors"
              >
                Skip for Now
              </button>

              <button
                type="button"
                onClick={() => handleFinishOnboarding(false)}
                className="px-5 py-2.5 rounded-xl bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] font-semibold text-xs shadow-sm transition-colors inline-flex items-center gap-1.5"
              >
                <span>Save Preferences</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Privacy Note */}
        <div className="mt-5 text-center border-t border-[#EBE3D7] pt-3.5">
          <p className="text-[11px] text-[#6E655E] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#7A3646] shrink-0" />
            <span>Your wardrobe, saved looks, and uploaded photos remain private to your account.</span>
          </p>
        </div>
      </div>
    </div>
  );
};
