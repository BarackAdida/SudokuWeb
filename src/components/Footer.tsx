import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { PLAY_STORE_URL } from '../constants';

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
              <Link to="/login">Login</Link>
              <Link to="/signup">Sign up</Link>
            </>
          )}
          <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer">
            Google Play
          </a>
          <Link to="/policy">Privacy Policy</Link>
        </nav>

        <p className="footer-note">
          Last updated 10 October 2026 · © Sudoku Stack
        </p>
      </div>
    </footer>
  );
}