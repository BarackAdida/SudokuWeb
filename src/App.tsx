import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AuthPage from './pages/AuthPage';
import Policy from './pages/policy';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

function AppLayout() {
  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  const isPolicy = path === '/privacy-policy';

  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        {isPolicy ? (
          <Policy />
        ) : (
          <AuthPage googleEnabled={Boolean(GOOGLE_CLIENT_ID)} />
        )}
      </main>
      <Footer />
    </div>
  );
}

function App() {
  const inner = (
    <AuthProvider>
      <AppLayout />
    </AuthProvider>
  );

  if (!GOOGLE_CLIENT_ID) return inner;

  return <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{inner}</GoogleOAuthProvider>;
}

export default App;