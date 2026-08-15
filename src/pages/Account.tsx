import { useEffect, useState } from 'react';
import {
  Banner,
  Button,
  Card,
  Field,
  Input,
  PageHeader,
  SectionTitle,
} from '../components/ui';
import { Icon } from '../components/ui/Icon';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { UserProfile } from '../lib/types';

/**
 * Contact details and session.
 *
 * The fields here are the ones that get typed into LinkedIn's application
 * forms verbatim, so they are worth getting right — a wrong phone number
 * silently makes every application undeliverable.
 */
export function Account({
  user,
  onUpdated,
  onSignOut,
}: {
  user: UserProfile;
  onUpdated: (next: UserProfile) => void;
  onSignOut: () => void;
}) {
  const [draft, setDraft] = useState<UserProfile>(user);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(user);
  }, [user]);

  const patch = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setDraft({ ...draft, [key]: value });
    setSaved(false);
  };

  const save = async () => {
    setSaving(true);
    setError(null);

    try {
      const updated = await api.updateProfile({
        fullName: draft.fullName,
        phone: draft.phone,
        phoneCountryCode: draft.phoneCountryCode,
        location: draft.location,
        linkedinUrl: draft.linkedinUrl,
        portfolioUrl: draft.portfolioUrl,
      });
      onUpdated(updated);
      setSaved(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mv-fade">
      <PageHeader title="Account" subtitle="Details used to fill in application forms." />

      {error ? <Banner tone="danger" onDismiss={() => setError(null)}>{error}</Banner> : null}
      {saved ? <Banner tone="success" onDismiss={() => setSaved(false)}>Profile saved.</Banner> : null}

      <div
        className="mv-autogrid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)',
          gap: 16,
          alignItems: 'start',
        }}
      >
        <Card>
          <SectionTitle>Your details</SectionTitle>

          <Field label="Full name">
            <Input value={draft.fullName} onChange={(event) => patch('fullName', event.target.value)} />
          </Field>

          <Field label="Email" hint="Sign-in address. Contact us to change it.">
            <Input value={draft.email} disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 10 }}>
            <Field label="Dial code">
              <Input
                value={draft.phoneCountryCode}
                placeholder="+44"
                onChange={(event) => patch('phoneCountryCode', event.target.value)}
              />
            </Field>
            <Field label="Phone" hint="Typed into LinkedIn's phone field verbatim.">
              <Input
                value={draft.phone}
                placeholder="7700900000"
                onChange={(event) => patch('phone', event.target.value)}
              />
            </Field>
          </div>

          <Field label="Location">
            <Input
              value={draft.location}
              placeholder="London, United Kingdom"
              onChange={(event) => patch('location', event.target.value)}
            />
          </Field>

          <Field label="LinkedIn profile">
            <Input
              value={draft.linkedinUrl}
              placeholder="https://linkedin.com/in/…"
              onChange={(event) => patch('linkedinUrl', event.target.value)}
            />
          </Field>

          <Field label="Portfolio / website">
            <Input
              value={draft.portfolioUrl}
              placeholder="https://…"
              onChange={(event) => patch('portfolioUrl', event.target.value)}
            />
          </Field>

          <Button variant="brand" loading={saving} onClick={save}>
            Save profile
          </Button>
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card>
            <SectionTitle>Activity</SectionTitle>
            <Row label="Applications submitted" value={String(user.applicationsSubmitted)} />
            <Row label="Last application" value={formatDateTime(user.lastApplicationAt)} />
            <Row label="Primary CV" value={user.primaryCvId ? 'Set' : 'Not set'} />
          </Card>

          <Card>
            <SectionTitle>Session</SectionTitle>
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '0 0 12px', lineHeight: 1.55 }}>
              Signing out here does not stop a run already in progress — use the extension's side
              panel for that.
            </p>
            <Button variant="secondary" fullWidth iconLeft={<Icon name="logout" size={15} />} onClick={onSignOut}>
              Sign out
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 14,
        padding: '8px 0',
        borderBottom: '1px solid var(--border-subtle)',
        fontSize: 13,
      }}
    >
      <span style={{ color: 'var(--text-subtle)' }}>{label}</span>
      <span style={{ fontWeight: 600, color: 'var(--text-strong)' }}>{value}</span>
    </div>
  );
}

