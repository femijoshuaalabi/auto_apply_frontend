import { useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Icon, type IconName } from '../ui/Icon';
import { Badge } from '../ui';
import type { UserProfile } from '../../lib/types';

interface NavEntry {
  to: string;
  label: string;
  icon: IconName;
  /** Rendered as an indented sub-list, like the reference dashboard's groups. */
  children?: Array<{ to: string; label: string }>;
}

const PRIMARY_NAV: NavEntry[] = [
  { to: '/', label: 'Overview', icon: 'dashboard' },
  { to: '/applications', label: 'Applications', icon: 'applications' },
  {
    to: '/resumes',
    label: 'AI Tailored Résumé',
    icon: 'sparkle',
    children: [
      { to: '/resumes', label: 'Saved résumés' },
      { to: '/resumes/generate', label: 'Tailor a résumé' },
    ],
  },
  { to: '/documents', label: 'CVs & Profiles', icon: 'document' },
  { to: '/preferences', label: 'Preferences', icon: 'sliders' },
];

const SECONDARY_NAV: NavEntry[] = [{ to: '/account', label: 'Account', icon: 'user' }];

export function Shell({
  user,
  onSignOut,
  children,
}: {
  user: UserProfile;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div style={{ display: 'flex', height: '100%', background: 'var(--surface-page)' }}>
      <Sidebar open={navOpen} onNavigate={() => setNavOpen(false)} onSignOut={onSignOut} />

      {/* Scrim behind the off-canvas sidebar on small screens. */}
      {navOpen ? (
        <div
          onClick={() => setNavOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(20,20,19,0.35)' }}
        />
      ) : null}

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <TopBar user={user} onToggleNav={() => setNavOpen((open) => !open)} />
        <main style={{ flex: 1, overflowY: 'auto' }}>
          <div
            style={{
              maxWidth: 1280,
              margin: '0 auto',
              padding: '26px 22px 64px',
            }}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

function Sidebar({
  open,
  onNavigate,
  onSignOut,
}: {
  open: boolean;
  onNavigate: () => void;
  onSignOut: () => void;
}) {
  const location = useLocation();

  return (
    <aside
      className="mv-sidebar"
      data-open={open}
      style={{
        width: 244,
        flexShrink: 0,
        background: 'var(--surface-inverse)',
        color: 'var(--text-on-dark)',
        display: 'flex',
        flexDirection: 'column',
        padding: '18px 12px',
        gap: 4,
        overflowY: 'auto',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '2px 8px 18px' }}>
        <img src="/brand/logo.png" alt="" width={26} height={26} style={{ borderRadius: 7 }} />
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontFamily: 'var(--font-brand)',
              fontWeight: 700,
              fontSize: 15,
              letterSpacing: 'var(--tracking-tight)',
              lineHeight: 1.1,
            }}
          >
            AutoApply
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--mv-ink-500)' }}>by Mevron</div>
        </div>
      </div>

      {PRIMARY_NAV.map((entry) => (
        <NavItem key={entry.to} entry={entry} pathname={location.pathname} onNavigate={onNavigate} />
      ))}

      <div
        style={{
          margin: '14px 8px 8px',
          paddingTop: 14,
          borderTop: '1px solid rgba(255,255,255,0.09)',
        }}
      >
        <span
          className="mv-eyebrow"
          style={{ color: 'var(--mv-ink-500)', fontSize: 10 }}
        >
          Other
        </span>
      </div>

      {SECONDARY_NAV.map((entry) => (
        <NavItem key={entry.to} entry={entry} pathname={location.pathname} onNavigate={onNavigate} />
      ))}

      <button
        type="button"
        onClick={onSignOut}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 11,
          padding: '9px 12px',
          marginTop: 'auto',
          border: 'none',
          background: 'transparent',
          color: 'var(--mv-ink-400)',
          borderRadius: 'var(--radius-md)',
          cursor: 'pointer',
          fontSize: 13.5,
          fontFamily: 'var(--font-brand)',
          fontWeight: 500,
          textAlign: 'left',
        }}
      >
        <Icon name="logout" size={17} />
        Sign out
      </button>
    </aside>
  );
}

function NavItem({
  entry,
  pathname,
  onNavigate,
}: {
  entry: NavEntry;
  pathname: string;
  onNavigate: () => void;
}) {
  // A section counts as active for any path beneath it, so the group stays
  // expanded while you're inside it.
  const sectionActive =
    entry.to === '/' ? pathname === '/' : pathname === entry.to || pathname.startsWith(`${entry.to}/`);

  return (
    <div>
      <NavLink
        to={entry.to}
        end={entry.to === '/'}
        onClick={onNavigate}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 11,
          padding: '9px 12px',
          borderRadius: 'var(--radius-md)',
          fontSize: 13.5,
          fontFamily: 'var(--font-brand)',
          fontWeight: sectionActive ? 600 : 500,
          background: sectionActive ? 'var(--mv-orange)' : 'transparent',
          color: sectionActive ? 'var(--action-brand-text)' : 'var(--mv-ink-300)',
          transition: 'background var(--dur-fast) var(--ease-out)',
        }}
      >
        <Icon name={entry.icon} size={17} />
        <span className="mv-truncate">{entry.label}</span>
      </NavLink>

      {entry.children && sectionActive ? (
        <div style={{ marginTop: 2, marginBottom: 4 }}>
          {entry.children.map((child) => {
            const active = pathname === child.to;
            return (
              <NavLink
                key={child.to}
                to={child.to}
                onClick={onNavigate}
                style={{
                  display: 'block',
                  padding: '7px 12px 7px 40px',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 12.5,
                  color: active ? 'var(--mv-white)' : 'var(--mv-ink-500)',
                  fontWeight: active ? 600 : 400,
                  background: active ? 'rgba(255,255,255,0.08)' : 'transparent',
                }}
              >
                {child.label}
              </NavLink>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function TopBar({ user, onToggleNav }: { user: UserProfile; onToggleNav: () => void }) {
  const initials = user.fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '0 22px',
        height: 62,
        flexShrink: 0,
        background: 'var(--surface-card)',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <button
        type="button"
        className="mv-sidebar-toggle"
        aria-label="Toggle navigation"
        onClick={onToggleNav}
        style={{
          display: 'none',
          alignItems: 'center',
          justifyContent: 'center',
          width: 34,
          height: 34,
          border: '1px solid var(--border-default)',
          background: 'var(--surface-card)',
          borderRadius: 'var(--radius-md)',
          cursor: 'pointer',
        }}
      >
        <Icon name="menu" size={18} />
      </button>

      <a
        href="https://www.linkedin.com/jobs/"
        target="_blank"
        rel="noreferrer"
        style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5 }}
      >
        <img src="/brand/linkedin.svg" alt="" width={15} height={15} />
        <Badge tone="brand">LinkedIn</Badge>
      </a>

      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ textAlign: 'right', lineHeight: 1.25 }}>
          <div
            className="mv-truncate"
            style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-strong)', maxWidth: 180 }}
          >
            {user.fullName}
          </div>
          <div
            className="mv-truncate"
            style={{ fontSize: 11, color: 'var(--text-subtle)', maxWidth: 180 }}
          >
            {user.email}
          </div>
        </div>
        <div
          aria-hidden="true"
          style={{
            width: 34,
            height: 34,
            borderRadius: '50%',
            background: 'var(--mv-orange)',
            color: 'var(--mv-black)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-brand)',
            fontWeight: 700,
            fontSize: 12.5,
            flexShrink: 0,
          }}
        >
          {initials || '?'}
        </div>
      </div>
    </header>
  );
}
