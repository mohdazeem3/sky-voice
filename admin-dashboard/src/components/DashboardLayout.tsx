import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function DashboardLayout() {
  const { adminUser, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const pageTitle = location.pathname.startsWith('/leads/')
    ? 'Customer Details'
    : location.pathname.startsWith('/leads')
      ? 'Customer Leads'
      : 'Dashboard';

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    navigate('/login', { replace: true });
  };

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <div className="app-shell">
      {mobileMenuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={closeMenu}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${mobileMenuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand-mark" aria-hidden="true">
            SV
          </div>
          <div className="brand-text">
            <span className="brand-title">Sky Voice</span>
            <span className="brand-subtitle">Languages Admin</span>
          </div>
          <button
            type="button"
            className="icon-btn mobile-close-btn"
            onClick={closeMenu}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main Navigation">
          <div className="nav-section-label">Overview</div>
          <NavLink
            to="/"
            end
            onClick={closeMenu}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item-active' : ''}`
            }
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/leads"
            onClick={closeMenu}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item-active' : ''}`
            }
          >
            <Users size={18} />
            <span>Customer Leads</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="admin-badge-card">
            <div className="admin-badge-top">
              <ShieldCheck size={16} className="accent-icon" />
              <span>Authorized Admin</span>
            </div>
            <div className="admin-name" title={adminUser?.email}>
              {adminUser?.full_name || 'Administrator'}
            </div>
            <div className="admin-email" title={adminUser?.email}>
              {adminUser?.email}
            </div>
          </div>

          <button
            type="button"
            className="btn-signout"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <LogOut size={16} />
            <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="topbar-title">{pageTitle}</h1>
              <p className="topbar-subtitle">
                AIRAS Eligibility Test — Customer Enquiry Management
              </p>
            </div>
          </div>

          <div className="topbar-right">
            <span className="security-pill">
              <ShieldCheck size={14} />
              <span>RLS Protected</span>
            </span>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
