import { Badge, type Tone } from './index';
import { Icon, type IconName } from './Icon';
import type { ApplicationStatus, CvStatus } from '../../lib/types';

/**
 * Status is always shown as icon + text + colour.
 *
 * Colour alone is never the carrier — that is what keeps these readable for
 * colour-blind users and in forced-colours mode.
 */

const APPLICATION_STATUS: Record<ApplicationStatus, { tone: Tone; icon: IconName; label: string }> = {
  submitted: { tone: 'success', icon: 'check', label: 'Submitted' },
  'needs-review': { tone: 'info', icon: 'eye', label: 'Needs review' },
  'in-progress': { tone: 'warning', icon: 'clock', label: 'In progress' },
  skipped: { tone: 'neutral', icon: 'ban', label: 'Skipped' },
  failed: { tone: 'danger', icon: 'alert', label: 'Failed' },
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const config = APPLICATION_STATUS[status] ?? APPLICATION_STATUS.skipped;
  return (
    <Badge tone={config.tone}>
      <Icon name={config.icon} size={11} strokeWidth={2.6} />
      {config.label}
    </Badge>
  );
}

const CV_STATUS: Record<CvStatus, { tone: Tone; icon: IconName; label: string }> = {
  ready: { tone: 'success', icon: 'check', label: 'Ready' },
  parsing: { tone: 'info', icon: 'clock', label: 'Reading' },
  uploaded: { tone: 'neutral', icon: 'clock', label: 'Uploaded' },
  failed: { tone: 'danger', icon: 'alert', label: 'Failed' },
};

export function CvStatusBadge({ status }: { status: CvStatus }) {
  const config = CV_STATUS[status] ?? CV_STATUS.uploaded;
  return (
    <Badge tone={config.tone}>
      <Icon name={config.icon} size={11} strokeWidth={2.6} />
      {config.label}
    </Badge>
  );
}

/**
 * Match score as a number plus a proportional bar.
 *
 * The bar is the redundant channel: length carries the value even where the
 * orange fill sits below the 3:1 contrast floor.
 */
export function ScoreBar({ score, width = 84 }: { score: number; width?: number }) {
  if (!score) return <span style={{ color: 'var(--text-disabled)' }}>—</span>;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
      <div
        style={{
          width,
          height: 6,
          borderRadius: 'var(--radius-pill)',
          background: 'var(--surface-sunken)',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: `${Math.min(100, score)}%`,
            height: '100%',
            borderRadius: 'var(--radius-pill)',
            background: score >= 70 ? 'var(--mv-success)' : 'var(--mv-orange)',
          }}
        />
      </div>
      <span className="mv-numeric" style={{ fontSize: 12.5, fontWeight: 600 }}>
        {score}
      </span>
    </div>
  );
}
