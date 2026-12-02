import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Brand } from "../components/common/Brand";
import { userNavLinks } from "../config/navigationConfig";
import { useAuth } from "../context/AuthContext";
import { useWallet } from "../context/WalletContext";
import { ADMIN_ROLES, INSTITUTION_ROLES } from "../constants/roles";
import { Icon } from "../components/common/Icon";
import { SidebarButton } from "../components/common/SidebarButton";

export function UserLayout() {
  const { user, logout } = useAuth();
  const { wallet } = useWallet();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const isAdmin = user && ADMIN_ROLES.includes(user.role);
  const isInstitution = user && (INSTITUTION_ROLES.includes(user.role) || Boolean(user.institutionId));

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      )}
      <aside className={`app-sidebar${sidebarOpen ? " open" : ""}`}>
        <div className="sidebar-header-row">
          <Brand to="/app" />
          <SidebarButton close onClick={() => setSidebarOpen(false)} />
        </div>
        <nav className="sidebar-nav" aria-label="User application navigation">
          {userNavLinks.filter((item) => !item.roles || item.roles.includes(user?.role)).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/app"}
              className="sidebar-link"
              onClick={() => setSidebarOpen(false)}
            >
              <Icon name={item.icon} />{item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          {isInstitution && (
            <Link className="sidebar-link" to="/institution" onClick={() => setSidebarOpen(false)}>
              <Icon name="building" />Institutional Portal
            </Link>
          )}
          {isAdmin && (
            <Link className="sidebar-link" to="/admin" onClick={() => setSidebarOpen(false)}>
              <Icon name="document" />Super Admin Panel
            </Link>
          )}
          <button type="button" className="button button-outline button-small" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <div className="topbar-left">
            <SidebarButton onClick={() => setSidebarOpen(true)} />
            <strong className="topbar-user-name">{user?.name}</strong>
            <span className="badge topbar-role-badge">
              {user?.role?.replace(/_/g, " ")}
            </span>
          </div>
          <div className="topbar-meta">
            <Link to="/app/wallet" className="credit-pill">
              Credits: {wallet ? wallet.availableCredits.toLocaleString("en-IN") : "0"}
            </Link>
            <Link to="/" className="login-link desktop-only-link">
              Public Site
            </Link>
          </div>
        </header>
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
