import { Navigate } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';

import DashboardLayout from './components/layout/DashboardLayout';
import PublicLayout from './components/layout/PublicLayout';
import { AuthGate, LandingGate, RequireAuth } from './components/layout/RouteGuards';
import DashboardPage from './pages/DashboardPage';
import ClassicStatsPage from './pages/ClassicStatsPage';
import KillerStatsPage from './pages/KillerStatsPage';
import RankingsPage from './pages/RankingsPage';
import AchievementsPage from './pages/AchievementsPage';
import PersonalBestsPage from './pages/PersonalBestsPage';
import StreakPage from './pages/StreakPage';
import SocialPage from './pages/SocialPage';
import WalletPage from './pages/WalletPage';
import Policy from './pages/policy';

export const routes: RouteObject[] = [
  { path: '/', element: <LandingGate /> },
  { path: '/login', element: <AuthGate initialScreen="login" /> },
  { path: '/signup', element: <AuthGate initialScreen="signup" /> },
  { path: '/reset-password', element: <AuthGate initialScreen="forgot" /> },
  { path: '/forgot-password', element: <AuthGate initialScreen="forgot" /> },

  {
    path: '/policy',
    element: (
      <PublicLayout>
        <Policy />
      </PublicLayout>
    ),
  },
  { path: '/privacy-policy', element: <Navigate to="/policy" replace /> },

  {
    path: '/dashboard',
    element: (
      <RequireAuth>
        <DashboardLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'classic-stats', element: <ClassicStatsPage /> },
      { path: 'killer-stats', element: <KillerStatsPage /> },
      { path: 'rankings', element: <RankingsPage /> },
      { path: 'achievements', element: <AchievementsPage /> },
      { path: 'personal-bests', element: <PersonalBestsPage /> },
      { path: 'streak', element: <StreakPage /> },
      { path: 'social', element: <SocialPage /> },
      { path: 'wallet', element: <WalletPage /> },
    ],
  },

  { path: '*', element: <Navigate to="/" replace /> },
];