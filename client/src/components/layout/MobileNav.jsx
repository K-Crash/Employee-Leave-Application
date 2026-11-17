import React, { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';

export default function MobileNav({
  open,
  onClose,
  user,
  navItems,
  onLogout,
}) {
  const location = useLocation();

  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <nav
      id="mobile-nav-drawer"
      className="mobile-drawer no-print"
      aria-label="Mobile navigation"
    >
      {user ? (
        <>
          <div className="mobile-drawer__user">
            <div>
              <strong>{user.name}</strong>
              <div style={{ fontSize: '0.78rem', opacity: 0.85 }}>
                {user.department}
              </div>
            </div>
            <span className="app-user-pill__role">
              {user.role === 'admin' ? 'Admin' : 'Employee'}
            </span>
          </div>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `mobile-drawer__link ${
                  isActive ? 'mobile-drawer__link--active' : ''
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <button
            type="button"
            className="btn btn--header-logout btn--block"
            style={{ marginTop: '0.5rem' }}
            onClick={onLogout}
          >
            Sign Out
          </button>
        </>
      ) : (
        <>
          <NavLink
            to="/login"
            className={({ isActive }) =>
              `mobile-drawer__link ${
                isActive ? 'mobile-drawer__link--active' : ''
              }`
            }
          >
            Sign In
          </NavLink>
          <NavLink
            to="/register"
            className={({ isActive }) =>
              `mobile-drawer__link ${
                isActive ? 'mobile-drawer__link--active' : ''
              }`
            }
          >
            Employee Registration
          </NavLink>
        </>
      )}
    </nav>
  );
}
