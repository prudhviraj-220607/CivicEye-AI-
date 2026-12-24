import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BrandLogo } from './BrandLogo';

export const Navbar: React.FC = () => {
  const { user, profile, isAdmin, signOutUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    try {
      await signOutUser();
      closeMenu();
      showToast({ type: 'info', title: 'Signed out', description: 'You have been securely logged out.' });
      navigate('/');
    } catch {
      showToast({ type: 'error', title: 'Sign-out failed', description: 'Please try again.' });
    }
  };

  const initials = (profile?.name || user?.email || 'C')
    .split(/\s+/)
    .map((part) => part[0]?.toUpperCase())
    .slice(0, 2)
    .join('');

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" onClick={closeMenu} aria-label="CivicEye AI Home">
          <BrandLogo />
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Home
          </NavLink>
          <NavLink to="/map" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <MapPin size={15} />
            Live Map
          </NavLink>
          <NavLink to="/report" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <PlusCircle size={15} />
            Report Issue
          </NavLink>
          {user && (
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <LayoutDashboard size={15} />
              Dashboard
            </NavLink>
          )}
          <NavLink
            to={isAdmin ? '/admin' : '/admin/login'}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <ShieldCheck size={15} />
            Admin
          </NavLink>
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <Link to="/profile" className="nav-user-pill">
                <span className="nav-avatar" aria-hidden="true">
                  {initials}
                </span>
                <span>{profile?.name || 'Profile'}</span>
              </Link>
              <button type="button" className="btn btn-ghost-light btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost-light btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="nav-mobile-toggle"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      <div className={`mobile-drawer${menuOpen ? ' open' : ''}`} aria-label="Mobile navigation">
        <div className="mobile-drawer-links">
          <NavLink to="/" end onClick={closeMenu} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Home
          </NavLink>
          <NavLink to="/map" onClick={closeMenu} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <MapPin size={16} /> Live Map
          </NavLink>
          <NavLink to="/report" onClick={closeMenu} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <PlusCircle size={16} /> Report an Issue
          </NavLink>
          {user && (
            <NavLink to="/dashboard" onClick={closeMenu} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <LayoutDashboard size={16} /> Citizen Dashboard
            </NavLink>
          )}
          <NavLink
            to={isAdmin ? '/admin' : '/admin/login'}
            onClick={closeMenu}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <ShieldCheck size={16} /> Admin Portal
          </NavLink>

          <div className="mobile-drawer-divider" />

          {user ? (
            <>
              <NavLink to="/profile" onClick={closeMenu} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                <UserIcon size={16} /> Profile ({profile?.name || user.email})
              </NavLink>
              <button
                type="button"
                className="btn btn-outline-light btn-full"
                onClick={handleLogout}
                style={{ marginTop: 8 }}
              >
                <LogOut size={16} /> Sign Out
              </button>
            </>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 6 }}>
              <Link to="/login" onClick={closeMenu} className="btn btn-outline-light">
                Sign In
              </Link>
              <Link to="/register" onClick={closeMenu} className="btn btn-primary">
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
