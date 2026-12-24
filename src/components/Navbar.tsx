import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  const initial = user?.username ? user.username.charAt(0).toUpperCase() : '?';

  return (
    <aside className="site-nav">
      <div className="nav-inner">
        <div className="nav-top">
          <Link className="nav-brand" to={isAuthenticated ? '/dashboard' : '/'}>
            <span className="nav-brand-mark">S</span>
            <span>Sudoku Stack</span>
          </Link>

          <nav className="nav-links" aria-label="Primary navigation">
            {isAuthenticated ? (
              <NavLink
                to="/dashboard"
                end
                className={({ isActive }) =>
                  `nav-link nav-link-primary${isActive ? ' nav-link-active' : ''}`
                }
              >
                Dashboard
              </NavLink>
            ) : (
              <>
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `nav-link${isActive ? ' nav-link-active' : ''}`
                  }
                >
                  Login
                </NavLink>

                <NavLink
                  to="/signup"
                  className={({ isActive }) =>
                    `nav-link nav-link-primary${isActive ? ' nav-link-active' : ''}`
                  }
                >
                  Sign up
                </NavLink>

                <NavLink
                  to="/reset-password"
                  className={({ isActive }) =>
                    `nav-link${isActive ? ' nav-link-active' : ''}`
                  }
                >
                  Reset password
                </NavLink>
              </>
            )}
          </nav>
        </div>

        <div className="nav-bottom">
          {isAuthenticated && user && (
            <div className="nav-user">
              <div className="nav-avatar" aria-hidden="true">
                {initial}
              </div>
              <div className="nav-user-meta">
                <span className="nav-username">{user.username}</span>
                <span className="nav-user-sub">Player ID: {user.player_id}</span>
              </div>
            </div>
          )}

          <nav className="nav-links nav-links-bottom" aria-label="Secondary navigation">
            <button
              type="button"
              className="nav-link nav-button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode'}
            </button>

            <NavLink
              to="/policy"
              className={({ isActive }) =>
                `nav-link${isActive ? ' nav-link-active' : ''}`
              }
            >
              Privacy Policy
            </NavLink>

            {isAuthenticated && (
              <button
                type="button"
                className="nav-link nav-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            )}
          </nav>
        </div>
      </div>
    </aside>
  );
}