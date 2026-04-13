import React, { useState } from 'react';
import { authenticate } from '../api';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, Check, X, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PASSWORD_RULES = [
  { id: 'minLen', label: 'Minimum 6 characters', test: (p) => p.length >= 6 },
  { id: 'upper', label: 'At least 1 uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'At least 1 lowercase letter', test: (p) => /[a-z]/.test(p) },
  { id: 'special', label: 'At least 1 special character (!@#$%^&*)', test: (p) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(p) },
];

const Auth = () => {
  const [isLogin, setIsLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const allRulesPass = PASSWORD_RULES.every(r => r.test(password));
  const passwordsMatch = password === confirmPassword;

  const canSubmit = () => {
    if (!email || !password) return false;
    if (!isLogin && !allRulesPass) return false;
    if (!isLogin && !passwordsMatch) return false;
    if (!isLogin && !confirmPassword) return false;
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isLogin && !allRulesPass) {
      setError('Password does not meet the requirements.');
      return;
    }
    if (!isLogin && !passwordsMatch) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authenticate(email, password, isLogin ? 'login' : 'signup');
      if (res.token) {
        if (isLogin) {
          // Only login actually authenticates the user
          login({ email: res.user || email, token: res.token });
          navigate('/');
        } else {
          // Signup success → switch to login mode with success message
          setSuccessMsg('Account created successfully! Please log in.');
          setIsLogin(true);
          setPassword('');
          setConfirmPassword('');
        }
      }
    } catch (err) {
      setError(isLogin ? 'Invalid credentials. Please check your email and password.' : 'Signup failed. Email may already be registered.');
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = () => {
    setIsLogin(!isLogin);
    setError('');
    setSuccessMsg('');
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="flex-grow flex items-center justify-center p-6">
      <div className="glass-panel w-full max-w-md p-5 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-blue-500/15 rounded-full blur-2xl"></div>

        <div className="flex items-center justify-center gap-2 mb-2">
          <ShieldCheck size={28} className="text-indigo-400" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 text-center text-glow">
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </h2>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-400 p-3 rounded-lg mb-4 text-sm text-center">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="bg-green-500/20 border border-green-500/50 text-green-400 p-3 rounded-lg mb-4 text-sm text-center flex items-center justify-center gap-2">
            <Check size={16} />
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 relative z-10">
          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Email</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Mail size={18} />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-slate-900/50 border border-slate-700 text-white rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                placeholder="you@example.com"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock size={18} />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-slate-900/50 border border-slate-700 text-white rounded-lg pl-10 pr-10 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {/* Password strength rules — only visible during sign up */}
            {!isLogin && password.length > 0 && (
              <div className="mt-3 bg-slate-900/50 rounded-lg p-3 border border-slate-700/50">
                <p className="text-xs text-slate-500 uppercase tracking-wider mb-2 font-semibold">Password Requirements</p>
                <ul className="space-y-1.5">
                  {PASSWORD_RULES.map(rule => {
                    const passed = rule.test(password);
                    return (
                      <li key={rule.id} className={`flex items-center gap-2 text-xs transition-colors ${passed ? 'text-green-400' : 'text-slate-500'}`}>
                        {passed
                          ? <Check size={14} className="text-green-400 flex-shrink-0" />
                          : <X size={14} className="text-slate-600 flex-shrink-0" />
                        }
                        {rule.label}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {/* Confirm Password (signup only) */}
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Confirm Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock size={18} />
                </div>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  className={`w-full bg-slate-900/50 border text-white rounded-lg pl-10 pr-10 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ${
                    confirmPassword && !passwordsMatch ? 'border-red-500' : 'border-slate-700'
                  }`}
                  placeholder="Re-enter password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white"
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {confirmPassword && (
                <p className={`text-xs mt-1.5 flex items-center gap-1 ${passwordsMatch ? 'text-green-400' : 'text-red-400'}`}>
                  {passwordsMatch
                    ? <><Check size={12} /> Passwords match</>
                    : <><X size={12} /> Passwords do not match</>
                  }
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit() || submitting}
            className={`mt-2 w-full py-3 text-white rounded-lg font-bold shadow-[0_0_15px_rgba(79,70,229,0.3)] transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${
              canSubmit() && !submitting
                ? 'bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500'
                : 'bg-slate-700 cursor-not-allowed opacity-60'
            }`}
          >
            {submitting ? (
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
            ) : (
              isLogin ? 'Sign In' : 'Create Account'
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-slate-400 text-sm">
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={switchMode}
            className="text-indigo-400 font-medium hover:text-indigo-300"
          >
            {isLogin ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Auth;
