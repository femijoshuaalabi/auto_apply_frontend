import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Shell } from './components/layout/Shell';
import { Loading } from './components/ui';
import { SESSION_EXPIRED, api, token } from './lib/api';
import type { UserProfile } from './lib/types';
import { Account } from './pages/Account';
import { Applications } from './pages/Applications';
import { Documents } from './pages/Documents';
import { Overview } from './pages/Overview';
import { Preferences } from './pages/Preferences';
import { ResumeGenerator } from './pages/ResumeGenerator';
import { Resumes } from './pages/Resumes';
import { SignIn } from './pages/SignIn';

export function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checking, setChecking] = useState(true);

  const signOut = useCallback(() => {
    token.clear();
    setUser(null);
  }, []);

  // Validate any stored token once on load, so a stale one drops straight to
  // the sign-in screen instead of failing on the first data request.
  useEffect(() => {
    if (!token.get()) {
      setChecking(false);
      return;
    }

    api
      .me()
      .then(setUser)
      .catch(() => token.clear())
      .finally(() => setChecking(false));
  }, []);

  // Any 401 anywhere in the app ends the session.
  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener(SESSION_EXPIRED, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired);
  }, []);

  if (checking) {
    return (
      <div style={{ height: '100%', display: 'grid', placeItems: 'center' }}>
        <Loading label="Signing you in…" />
      </div>
    );
  }

  if (!user) return <SignIn onSignedIn={setUser} />;

  return (
    <BrowserRouter>
      <Shell user={user} onSignOut={signOut}>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/applications" element={<Applications />} />
          <Route path="/resumes" element={<Resumes />} />
          <Route path="/resumes/generate" element={<ResumeGenerator />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="/preferences" element={<Preferences />} />
          <Route
            path="/account"
            element={<Account user={user} onUpdated={setUser} onSignOut={signOut} />}
          />
          {/* Unknown paths fall back to the dashboard rather than a dead end. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Shell>
    </BrowserRouter>
  );
}
