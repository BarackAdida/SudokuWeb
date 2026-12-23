import { NavLink } from 'react-router-dom';

const navItems = [
  { to: '/dashboard', label: 'Overview', end: true },
  { to: '/dashboard/classic', label: 'Classic Stats' },
  { to: '/dashboard/killer', label: 'Killer Stats' },
  { to: '/dashboard/rankings', label: 'Rankings' },
];

export default function Sidebar() {
  return (
    <aside className="dashboard-sidebar">
      <div className="dashboard-brand">
        <img src="/sudokustack-icon.png" alt="" className="dashboard-brand-logo" />
        <span>SudokuStack</span>
      </div>
      <nav className="dashboard-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `dashboard-nav-link${isActive ? ' is-active' : ''}`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}