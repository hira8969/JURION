import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Brand } from "./Brand";
import { publicNavLinks } from "../../config/navigationConfig";
import { useAuth } from "../../context/AuthContext";
import { Icon } from "./Icon";

export function Header() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className="main-nav" aria-label="Main navigation">
          {publicNavLinks.map((item) => (
            <NavLink key={item.to} to={item.to}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="header-actions">
          {user ? (
            <Link className="button button-primary button-small" to="/app">
              Open Workspace
            </Link>
          ) : (
            <>
              <Link className="login-link desktop-only-link" to="/login">
                Sign in
              </Link>
              <Link className="button button-red button-small" to="/register">
                Get started
              </Link>
            </>
          )}
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label=<Icon name={menuOpen ? "close" : "menu"} />
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="mobile-nav-drawer" aria-label="Mobile navigation">
          {publicNavLinks.map((item) => (
            <NavLink key={item.to} to={item.to} onClick={() => setMenuOpen(false)}>
              {item.label}
            </NavLink>
          ))}
          {!user && (
            <div className="mobile-nav-actions">
              <Link className="button button-outline button-small" to="/login" onClick={() => setMenuOpen(false)}>
                Sign in
              </Link>
              <Link className="button button-red button-small" to="/register" onClick={() => setMenuOpen(false)}>
                Get started
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
