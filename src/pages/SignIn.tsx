import { useState } from 'react';
import { api } from '../lib/api';
import type { UserProfile } from '../lib/types';
import { Banner, Button, Card, Field, Input } from '../components/ui';

export function SignIn({ onSignedIn }: { onSignedIn: (user: UserProfile) => void }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!email || !password || (mode === 'signup' && !fullName)) {
      setError('Please fill in every field.');
      return;
    }

    setBusy(true);
    try {
      const user =
        mode === 'signin'
          ? await api.login(email, password)
          : await api.register({ email, password, fullName });
      onSignedIn(user);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100%',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        background: 'var(--surface-page)',
      }}
    >
      <div className="mv-fade" style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <img src="/brand/logo.png" alt="" width={48} height={48} style={{ borderRadius: 13 }} />
          <h1 style={{ fontSize: 24, marginTop: 14 }}>Mevron AutoApply</h1>
          <p
            style={{
              fontSize: 13.5,
              color: 'var(--text-muted)',
              marginTop: 7,
              lineHeight: 1.55,
            }}
          >
            Track every application, tune what you apply to, and keep your tailored résumés
            in one place.
          </p>
        </div>

        <Card padding={24}>
          {error ? <Banner tone="danger">{error}</Banner> : null}

          <form onSubmit={submit}>
            {mode === 'signup' ? (
              <Field label="Full name">
                <Input
                  value={fullName}
                  autoComplete="name"
                  placeholder="Ada Lovelace"
                  onChange={(event) => setFullName(event.target.value)}
                />
              </Field>
            ) : null}

            <Field label="Email">
              <Input
                type="email"
                value={email}
                autoComplete="email"
                placeholder="you@example.com"
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>

            <Field label="Password" hint={mode === 'signup' ? 'At least 8 characters' : undefined}>
              <Input
                type="password"
                value={password}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder="••••••••"
                onChange={(event) => setPassword(event.target.value)}
              />
            </Field>

            <Button type="submit" variant="brand" size="lg" fullWidth loading={busy}>
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </Button>
          </form>

          <div
            style={{
              textAlign: 'center',
              marginTop: 16,
              fontSize: 13,
              color: 'var(--text-muted)',
            }}
          >
            {mode === 'signin' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin');
                setError(null);
              }}
              style={{
                border: 'none',
                background: 'none',
                padding: 0,
                cursor: 'pointer',
                color: 'var(--text-accent)',
                fontWeight: 600,
              }}
            >
              {mode === 'signin' ? 'Sign up' : 'Sign in'}
            </button>
          </div>
        </Card>

        <p
          style={{
            fontSize: 11.5,
            color: 'var(--text-subtle)',
            textAlign: 'center',
            marginTop: 18,
            lineHeight: 1.55,
          }}
        >
          This is the same account the Chrome extension uses.
        </p>
      </div>
    </div>
  );
}
