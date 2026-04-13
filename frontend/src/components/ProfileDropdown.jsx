import React, { useState, useRef, useEffect } from 'react';
import { User, KeyRound, LogOut, X, Check, Eye, EyeOff, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { changePassword } from '../api';

const ProfileDropdown = ({ onLogout }) => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const dropdownRef = useRef(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirmNew, setShowConfirmNew] = useState(false);
  const [cpError, setCpError] = useState('');
  const [cpSuccess, setCpSuccess] = useState('');
  const [cpLoading, setCpLoading] = useState(false);



  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setCpError('');
    setCpSuccess('');

    if (newPassword.length < 6) {
      setCpError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setCpError('New passwords do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      setCpError('New password must be different from current password.');
      return;
    }

    setCpLoading(true);
    try {
      const emailPayload = user?.email || user?.user || user?.username || '';
      console.log('Attempting password change for:', emailPayload);
      await changePassword(emailPayload, currentPassword, newPassword);
      setCpSuccess(true);
      setTimeout(() => {
        setCpSuccess(false);
        setShowChangePassword(false);
        onLogout();
      }, 2000);
    } catch (err) {
      setCpError(err.response?.data?.error || 'Failed to change password.');
      // Remove error after 5 seconds instead of 3 to ensure readability
      setTimeout(() => setCpError(''), 5000);
    } finally {
      setCpLoading(false);
    }
  };



  const openChangePassword = () => {
    setIsOpen(false);
    setCpError('');
    setCpSuccess('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setShowChangePassword(true);
  };

  return (
    <>
      {/* Profile Icon Button */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          id="profile-button"
          className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 hover:from-indigo-400 hover:to-blue-500 text-white shadow-lg shadow-indigo-500/20 transition-all duration-300 active:scale-95 border border-indigo-400/30"
          aria-label="User profile menu"
        >
          <User size={20} />
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <div
            className="absolute right-0 mt-2 w-56 rounded-xl overflow-hidden shadow-2xl border border-slate-700/50 z-50"
            style={{
              background: 'rgba(15, 23, 42, 0.95)',
              backdropFilter: 'blur(20px)',
              animation: 'dropdownFadeIn 0.2s ease-out'
            }}
          >
            {/* User email header */}
            <div className="px-4 py-3 border-b border-slate-700/50">
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Signed in as</p>
              <p className="text-sm text-slate-200 truncate mt-0.5 font-medium">{user?.email || 'User'}</p>
            </div>


            {/* Logout */}
            <div className="border-t border-slate-700/50 py-1.5">
              <button
                onClick={() => { setIsOpen(false); onLogout(); }}
                id="menu-logout"
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all duration-200"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ======================== CHANGE PASSWORD MODAL ======================== */}
      {showChangePassword && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ animation: 'modalBgFadeIn 0.2s ease-out' }}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowChangePassword(false)} />
          <div
            className={`relative w-full max-w-sm rounded-2xl border ${cpError ? 'border-red-500/50' : 'border-slate-700/50'} shadow-2xl overflow-hidden`}
            style={{
              background: 'linear-gradient(135deg, rgba(30,41,59,0.97), rgba(15,23,42,0.98))',
              animation: cpError ? 'shakeError 0.4s ease-in-out' : 'modalSlideUp 0.3s ease-out'
            }}
          >
            <div className="absolute bottom-0 left-0 w-28 h-28 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <KeyRound size={22} className="text-amber-400" />
                Change Password
              </h3>
              <button
                onClick={() => setShowChangePassword(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

              {/* Full Success Overlay */}
              {cpSuccess && (
                <div className="absolute inset-0 z-50 bg-slate-900/95 backdrop-blur flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-300">
                  <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mb-4 shadow-[0_0_50px_rgba(34,197,94,0.4)]">
                    <Check size={40} className="text-green-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">Password Updated!</h3>
                  <p className="text-slate-400">Locking profile and redirecting to login...</p>
                  <div className="mt-6 flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="px-6 pb-6 space-y-4 relative z-10">
              {cpError && (
                <div className="bg-red-500/10 border-l-4 border-red-500 text-red-400 p-3 rounded text-sm flex items-center gap-2">
                  <X size={18} />
                  {cpError}
                </div>
              )}

              {/* Current Password */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Current Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Lock size={16} />
                  </div>
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-slate-900/60 border border-slate-700 text-white rounded-lg pl-9 pr-9 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    placeholder="Enter current password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-white"
                  >
                    {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">New Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Lock size={16} />
                  </div>
                  <input
                    type={showNew ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-slate-900/60 border border-slate-700 text-white rounded-lg pl-9 pr-9 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    placeholder="Enter new password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-white"
                  >
                    {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Confirm New Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Lock size={16} />
                  </div>
                  <input
                    type={showConfirmNew ? 'text' : 'password'}
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className={`w-full bg-slate-900/60 border text-white rounded-lg pl-9 pr-9 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ${
                      confirmNewPassword && newPassword !== confirmNewPassword ? 'border-red-500' : 'border-slate-700'
                    }`}
                    placeholder="Re-enter new password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmNew(!showConfirmNew)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-white"
                  >
                    {showConfirmNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {confirmNewPassword && (
                  <p className={`text-xs mt-1 flex items-center gap-1 ${newPassword === confirmNewPassword ? 'text-green-400' : 'text-red-400'}`}>
                    {newPassword === confirmNewPassword
                      ? <><Check size={12} /> Passwords match</>
                      : <><X size={12} /> Passwords do not match</>
                    }
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={cpLoading}
                className={`w-full py-3 mt-4 text-sm text-white rounded-xl font-extrabold tracking-wide transition-all duration-300 active:scale-[0.98] flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] ${
                  cpLoading 
                    ? 'bg-indigo-900/50 cursor-not-allowed text-indigo-300' 
                    : 'bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-500 hover:to-blue-400 font-bold hover:-translate-y-0.5'
                }`}
              >
                {cpLoading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                ) : (
                  'Update Password'
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Inline keyframe styles */}
      <style>{`
        @keyframes dropdownFadeIn {
          from { opacity: 0; transform: translateY(-8px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes modalBgFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes modalSlideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes shakeError {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-10px); }
          40% { transform: translateX(10px); }
          60% { transform: translateX(-10px); }
          80% { transform: translateX(10px); }
        }
      `}</style>
    </>
  );
};

export default ProfileDropdown;
