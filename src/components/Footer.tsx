import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span className="footer-brand">Sudoku Stack</span>

        <nav className="footer-links" aria-label="Footer navigation">
          {isAuthenticated ? (
            <Link to="/dashboard">Dashboard</Link>
          ) : (
            <>
              <Link to="/" state={{ screen: 'login' }}>
                Login
              </Link>
              <Link to="/" state={{ screen: 'signup' }}>
                Sign up
              </Link>
              <Link to="/" state={{ screen: 'forgot' }}>
                Reset password
              </Link>
            </>
          )}
          <Link to="/policy">Privacy Policy</Link>
        </nav>

        <p className="footer-note">
          Last updated 10 October 2026 · © Sudoku Stack
        </p>
      </div>
    </footer>
  );
}