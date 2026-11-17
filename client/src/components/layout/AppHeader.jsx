import React, { useState, useCallback } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import CvsuSeal from './CvsuSeal';
import MobileNav from './MobileNav';

const EMPLOYEE_NAV = [
  { to: '/dashboard', label: 'Dashboard', end: true },
  { to: '/apply', label: 'Apply for Leave' },
  { to: '/applications', label: 'My Applications' },
  { to: '/profile', label: 'My Profile' },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/review', label: 'Review Queue' },
  { to: '/admin/applications', label: 'All Applications' },
  { to: '/admin/employees', label: 'Employees' },
  { to: '/admin/leave-types', label: 'Leave Types' },
  { to: '/admin/reports', label: 'Leave Reports' },
  { to: '/admin/logs', label: 'Activity Logs' },
  { to: '/profile', label: 'My Profile' },
];

export default function AppHeader() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    showToast('You have been signed out.', 'success');
    navigate('/login');
  };

  const navItems = user
    ? user.role === 'admin'
      ? ADMIN_NAV
      : EMPLOYEE_NAV
    : [];

  const homeLink = !user
    ? '/login'
    : user.role === 'admin'
    ? '/admin'
    : '/dashboard';

  return (
    <header className="app-header no-print">
      <div className="app-header__top">
        <Link to={homeLink} className="app-brand">
          <div className="app-brand__seal">
            <CvsuSeal size={44} />
          </div>
          <div className="app-brand__text">
            <span className="app-brand__rp">Republic of the Philippines</span>
            <span className="app-brand__uni">CAVITE STATE UNIVERSITY</span>
            <span className="app-brand__campus">
              Don Severino de las Alas Campus · Indang, Cavite
            </span>
            <span className="app-brand__system">
              Leave Application System — College of Engineering and Information Technology
            </span>
          </div>
        </Link>

        <div className="app-header__right">
          {user ? (
            <>
              <div className="app-user-pill">
                <span>{user.name}</span>
                <span className="app-user-pill__role">
                  {user.role === 'admin' ? 'Administrator' : 'Employee'}
                </span>
              </div>
              <button
                type="button"
                className="btn btn--header-logout"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <NavLink to="/login" className="btn btn--header-logout">
                Sign In
              </NavLink>
              <NavLink
                to="/register"
                className="btn btn--sm"
                style={{
                  background: 'var(--cvsu-gold-500)',
                  color: 'var(--cvsu-green-900)',
                }}
              >
                Register
              </NavLink>
            </div>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? '✕' : '☰'}
        </button>
      </div>

      {user && (
        <div className="app-nav-bar">
          <nav className="app-nav" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `app-nav__link ${isActive ? 'app-nav__link--active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}

      <MobileNav
        open={mobileOpen}
        onClose={closeMobile}
        user={user}
        navItems={navItems}
        onLogout={handleLogout}
      />
    </header>
  );
}
