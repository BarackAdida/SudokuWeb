import { useAuth } from '../hooks/useAuth';

export default function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <span className="footer-brand">Sudoku Stack</span>

        <nav className="footer-links" aria-label="Footer navigation">
          {isAuthenticated ? (
            <a href="/dashboard">Dashboard</a>
          ) : (
            <>
              <a href="/login">Login</a>
              <a href="/signup">Sign up</a>
              <a href="/reset-password">Reset password</a>
            </>
          )}
          <a href="/privacy-policy">Privacy Policy</a>
        </nav>

        <p className="footer-note">
          Last updated 10 October 2026 · © Sudoku Stack
        </p>
      </div>
    </footer>
  );
}