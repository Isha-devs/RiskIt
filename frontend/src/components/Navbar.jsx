import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, LogOut, User, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ProfileDropdown from './ProfileDropdown';

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isLoggedIn, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const NavLink = ({ to, children, onClick }) => {
    const isActive = location.pathname === to;
    return (
      <Link
        to={to}
        onClick={onClick}
        className={`px-3 py-2 rounded-md font-medium transition-all duration-300 ${
          isActive
            ? 'text-white bg-slate-800 shadow-md border border-slate-700/50'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
        }`}
      >
        {children}
      </Link>
    );
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/auth');
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      <nav className="sticky top-0 z-50 glass-panel border-b border-slate-700/50 backdrop-blur-xl px-4 sm:px-6 py-3 sm:py-4 flex justify-between items-center rounded-none shadow-2xl">
        <div className="flex items-center gap-2">
          <Activity className="text-blue-500 animate-pulse" size={28} />
          <Link to="/" className="text-xl sm:text-2xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">
            RISKIT
          </Link>
        </div>

        {/* Desktop Nav */}
        <div className="hidden md:flex gap-4">
          <NavLink to="/">Dashboard</NavLink>
          <NavLink to="/simulate">Simulation</NavLink>
          <NavLink to="/policies">Policies</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/contact">Contact</NavLink>
        </div>

        <div className="flex gap-2 sm:gap-3 items-center">
          {isLoggedIn ? (
            <>
              {/* Desktop: Profile icon with dropdown */}
              <div className="hidden md:block">
                <ProfileDropdown onLogout={handleLogout} />
              </div>
            </>
          ) : (
            <Link
              to="/auth"
              className="hidden md:inline-flex px-5 py-2 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/30 transition-all active:scale-95"
            >
              Sign In
            </Link>
          )}

          {/* Hamburger button — visible on mobile */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg text-slate-300 hover:bg-slate-700 transition-colors"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={closeMobile}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="absolute top-0 right-0 w-72 h-full bg-slate-900 border-l border-slate-700/50 shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-700/50">
              <span className="text-lg font-bold text-white">Menu</span>
              <button onClick={closeMobile} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors">
                <X size={22} />
              </button>
            </div>

            {/* User info (mobile) — just profile icon & email */}
            {isLoggedIn && (
              <div className="flex items-center gap-3 text-sm text-slate-300 px-5 py-3 border-b border-slate-700/50">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white text-sm font-bold shadow-md">
                  {user?.email?.charAt(0).toUpperCase() || 'U'}
                </div>
                <span className="truncate">{user?.email || 'User'}</span>
              </div>
            )}

            {/* Nav links */}
            <div className="flex flex-col gap-1 p-4">
              <NavLink to="/" onClick={closeMobile}>Dashboard</NavLink>
              <NavLink to="/simulate" onClick={closeMobile}>Simulation</NavLink>
              <NavLink to="/policies" onClick={closeMobile}>Policies</NavLink>
              <NavLink to="/about" onClick={closeMobile}>About</NavLink>
              <NavLink to="/contact" onClick={closeMobile}>Contact</NavLink>
            </div>

            {/* Bottom action */}
            <div className="mt-auto p-4 border-t border-slate-700/50">
              {isLoggedIn ? (
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg bg-red-600/20 border border-red-500/30 hover:bg-red-600/40 text-red-400 transition-all active:scale-95"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              ) : (
                <Link
                  to="/auth"
                  onClick={closeMobile}
                  className="w-full flex items-center justify-center px-5 py-3 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/30 transition-all active:scale-95"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
