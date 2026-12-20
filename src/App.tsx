import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext'; 
import AuthPage from './pages/AuthPage'; 

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

function App() {
  const inner = (
    <AuthProvider>
      <AuthPage googleEnabled={Boolean(GOOGLE_CLIENT_ID)} />
    </AuthProvider>
  );

  if (!GOOGLE_CLIENT_ID) return inner;
  return <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{inner}</GoogleOAuthProvider>;
}

export default App;