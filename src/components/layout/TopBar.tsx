import { useAuthedUser } from '../../hooks/useAuthedUser';

export default function TopBar() {
  const { logout } = useAuthedUser();
  return (
    <header className="dashboard-topbar">
      <div className="dashboard-topbar-title">Analytics</div>
      <div className="dashboard-topbar-actions">
        <button type="button" className="dashboard-btn-ghost" onClick={logout}>
          Log out
        </button>
      </div>
    </header>
  );
}