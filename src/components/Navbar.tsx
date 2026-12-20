import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const path = typeof window !== 'undefined' ? window.location.pathname : '';

  function handleLogout() {
    logout();
    window.location.href = '/login';
  }

  const initial = user?.username
    ? user.username.charAt(0).toUpperCase()
    : '?';

  return (
    <aside className="site-nav">
      <div className="nav-inner">
        {/* Top: Brand + Main Navigation */}
        <div className="nav-top">
          <a className="nav-brand" href={isAuthenticated ? '/dashboard' : '/login'}>
            <span className="nav-brand-mark">S</span>
            <span>Sudoku Stack</span>
          </a>

          <nav className="nav-links" aria-label="Primary navigation">
            {isAuthenticated ? (
              <a
                className={`nav-link nav-link-primary${
                  path === '/dashboard' ? ' nav-link-active' : ''
                }`}
                href="/dashboard"
              >
                Dashboard
              </a>
            ) : (
              <>
                <a
                  className={`nav-link${
                    path === '/login' || path === '/' ? ' nav-link-active' : ''
                  }`}
                  href="/login"
                >
                  Login
                </a>

                <a
                  className={`nav-link nav-link-primary${
                    path === '/signup' ? ' nav-link-active' : ''
                  }`}
                  href="/signup"
                >
                  Sign up
                </a>

                <a
                  className={`nav-link${
                    path === '/reset-password' ? ' nav-link-active' : ''
                  }`}
                  href="/reset-password"
                >
                  Reset password
                </a>
              </>
            )}
          </nav>
        </div>

        {/* Bottom: User Profile + Privacy Policy + Logout */}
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
            <a
              className={`nav-link${
                path === '/privacy-policy' ? ' nav-link-active' : ''
              }`}
              href="/privacy-policy"
            >
              Privacy Policy
            </a>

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