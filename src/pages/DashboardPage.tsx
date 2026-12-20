import type { AuthUser } from '../context/AuthContext';

interface Props {
  user: AuthUser;
  onLogout: () => void;
}

export default function Dashboard({ user, onLogout }: Props) {
  return (
    <div className="dashboard">
      <div className="dashboard-card">
        <h1>Welcome, {user.username} 🎉</h1>
        <div className="user-info">
          <div>
            <span>User ID</span>
            <strong>{user.user_id}</strong>
          </div>
          <div>
            <span>Player ID</span>
            <strong>{user.player_id}</strong>
          </div>
          <div>
            <span>Pro</span>
            <strong>{user.has_pro ? 'Yes' : 'No'}</strong>
          </div>
          <div>
            <span>Killer access</span>
            <strong>{user.has_killer_access ? 'Yes' : 'No'}</strong>
          </div>
        </div>
        <button className="btn btn-secondary" onClick={onLogout}>
          Sign out
        </button>
      </div>
    </div>
  );
}