import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Brand } from "../components/common/Brand";
import { institutionNavLinks } from "../config/navigationConfig";
import { useAuth } from "../context/AuthContext";
import { Icon } from "../components/common/Icon";
import { SidebarButton } from "../components/common/SidebarButton";

export function InstitutionLayout() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      )}
      <aside className={`app-sidebar${sidebarOpen ? " open" : ""}`}>
        <div className="sidebar-header-row">
          <Brand to="/institution" />
          <SidebarButton close onClick={() => setSidebarOpen(false)} />
        </div>
        <nav className="sidebar-nav" aria-label="Institutional portal navigation">
          {institutionNavLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/institution"}
              className="sidebar-link"
              onClick={() => setSidebarOpen(false)}
            >
              <Icon name={item.icon} />{item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <Link className="sidebar-link" to="/app" onClick={() => setSidebarOpen(false)}>
            ← Research Workspace
          </Link>
        </div>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <div className="topbar-left">
            <SidebarButton onClick={() => setSidebarOpen(true)} />
            <strong>Institutional Portal</strong>
            <span className="badge topbar-role-badge">
              {user?.role?.replace(/_/g, " ")}
            </span>
          </div>
          <div className="topbar-meta">
            <Link to="/app" className="login-link">
              User App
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
