import { NavLink, Outlet } from 'react-router-dom';
import Navbar from '../Navbar';
import Footer from '../Footer';

const tabs = [
  { to: '/dashboard', label: 'Overview', end: true },
  { to: '/dashboard/classic-stats', label: 'Classic Stats' },
  { to: '/dashboard/killer-stats', label: 'Killer Stats' },
  { to: '/dashboard/rankings', label: 'Rankings' },
  { to: '/dashboard/achievements', label: 'Achievements' },
  { to: '/dashboard/personal-bests', label: 'Personal Bests' },
  { to: '/dashboard/streak', label: 'Streak' },
  { to: '/dashboard/social', label: 'Social' },
  { to: '/dashboard/wallet', label: 'Wallet' },
];

export default function DashboardLayout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <div className="dashboard-shell">
          <nav className="dashboard-tabs">
            {tabs.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `dashboard-tab${isActive ? ' is-active' : ''}`
                }
              >
                {tab.label}
              </NavLink>
            ))}
          </nav>
          <div className="dashboard-content">
            <Outlet />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}