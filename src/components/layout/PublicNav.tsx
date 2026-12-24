import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

export default function PublicNav() {
  const { isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="public-nav">
      <div className="public-nav-inner">
        <Link to="/" className="public-nav-brand">
          <span className="public-nav-mark">S</span>
          <span>Sudoku Stack</span>
        </Link>

        <nav className="public-nav-links" aria-label="Site">
          <Link to="/#features" className="public-nav-link">
            Features
          </Link>
          <Link to="/#modes" className="public-nav-link">
            Modes
          </Link>
          <Link to="/#download" className="public-nav-link">
            Download
          </Link>
          <NavLink
            to="/policy"
            className={({ isActive }) =>
              `public-nav-link${isActive ? ' is-active' : ''}`
            }
          >
            Privacy
          </NavLink>
        </nav>

        <div className="public-nav-actions">
          <button
            type="button"
            className="public-icon-btn"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>

          {isAuthenticated ? (
            <Link to="/dashboard" className="public-btn public-btn--primary">
              Open dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="public-btn public-btn--ghost">
                Log in
              </Link>
              <Link to="/signup" className="public-btn public-btn--primary">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}