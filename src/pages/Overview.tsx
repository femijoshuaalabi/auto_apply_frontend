import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ActivityTrend } from '../components/charts/ActivityTrend';
import { ScoreDistribution } from '../components/charts/ScoreDistribution';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  Loading,
  PageHeader,
  SectionTitle,
  Select,
  Table,
  Td,
  Th,
} from '../components/ui';
import { Icon } from '../components/ui/Icon';
import { StatGrid, StatTile } from '../components/ui/StatTile';
import { ApplicationStatusBadge, ScoreBar } from '../components/ui/StatusBadge';
import { api } from '../lib/api';
import { formatRelative } from '../lib/format';
import { useAsync } from '../lib/hooks';
import type { Application, ApplicationStats, Cv, Preference, Timeline } from '../lib/types';

export function Overview() {
  const [days, setDays] = useState(30);

  const stats = useAsync<ApplicationStats>(() => api.stats());
  const timeline = useAsync<Timeline>(() => api.timeline(days), [days]);
  const recent = useAsync<Application[]>(() => api.listApplications({ limit: 8 }));
  const preferences = useAsync<Preference>(() => api.preferences());
  const cvs = useAsync<Cv[]>(() => api.listCvs());

  /** Blocking gaps that stop a run before it starts. */
  const blockers = useMemo(() => {
    const list: Array<{ message: string; to: string; cta: string }> = [];
    if (cvs.data && !cvs.data.some((cv) => cv.status === 'ready')) {
      list.push({ message: 'No parsed CV on file — résumés can’t be tailored without one.', to: '/documents', cta: 'Upload a CV' });
    }
    if (preferences.data && !preferences.data.roles.length) {
      list.push({ message: 'No job roles configured, so there is nothing to search for.', to: '/preferences', cta: 'Set roles' });
    }
    return list;
  }, [cvs.data, preferences.data]);

  const successRate =
    stats.data && stats.data.total > 0
      ? Math.round((stats.data.submitted / stats.data.total) * 100)
      : 0;

  return (
    <div className="mv-fade">
      <PageHeader
        title="Overview"
        subtitle="How your AutoApply runs are going."
        actions={
          <Button
            variant="secondary"
            iconLeft={<Icon name="refresh" size={15} />}
            onClick={() => {
              void stats.reload();
              void timeline.reload();
              void recent.reload();
            }}
          >
            Refresh
          </Button>
        }
      />

      {blockers.map((blocker) => (
        <Banner key={blocker.to} tone="warning">
          {blocker.message}{' '}
          <Link to={blocker.to} style={{ fontWeight: 700, textDecoration: 'underline' }}>
            {blocker.cta}
          </Link>
        </Banner>
      ))}

      {stats.error ? <Banner tone="danger">{stats.error}</Banner> : null}

      <StatGrid>
        <StatTile
          label="Daily limit"
          value={stats.data ? `${stats.data.submittedToday} / ${stats.data.dailyLimit || '∞'}` : '—'}
          hint={
            stats.data?.dailyRemaining !== null && stats.data
              ? `${stats.data.dailyRemaining} left today`
              : 'No daily cap set'
          }
          meter={
            stats.data && stats.data.dailyLimit
              ? { current: stats.data.submittedToday, total: stats.data.dailyLimit }
              : undefined
          }
          icon={<Icon name="clock" size={16} />}
        />
        <StatTile
          label="Applications submitted"
          value={stats.data?.submitted ?? '—'}
          hint={`${stats.data?.total ?? 0} jobs reviewed in total`}
          accent="var(--mv-success)"
          icon={<Icon name="check" size={16} />}
        />
        <StatTile
          label="Apply rate"
          value={`${successRate}%`}
          hint="Share of reviewed jobs you applied to"
          icon={<Icon name="trend" size={16} />}
        />
        <StatTile
          label="Needs review"
          value={stats.data?.needsReview ?? '—'}
          hint="Submitted with low-confidence answers"
          accent={stats.data?.needsReview ? 'var(--mv-info)' : undefined}
          icon={<Icon name="eye" size={16} />}
        />
      </StatGrid>

      <div
        className="mv-autogrid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.55fr) minmax(0, 1fr)',
          gap: 14,
          marginTop: 14,
        }}
      >
        <Card>
          <SectionTitle
            action={
              <Select
                value={days}
                aria-label="Time range"
                onChange={(event) => setDays(Number(event.target.value))}
                style={{ width: 128, height: 32, fontSize: 12.5 }}
              >
                <option value={7}>Last 7 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
              </Select>
            }
          >
            Daily activity
          </SectionTitle>
          {timeline.loading ? (
            <Loading />
          ) : (
            <ActivityTrend data={timeline.data?.series ?? []} />
          )}
        </Card>

        <Card>
          <SectionTitle
            action={
              <Link
                to="/preferences"
                style={{ fontSize: 11.5, color: 'var(--text-accent)', fontWeight: 600 }}
              >
                Tune cut-off
              </Link>
            }
          >
            Match scores
          </SectionTitle>
          {timeline.loading ? (
            <Loading />
          ) : (
            <ScoreDistribution
              buckets={timeline.data?.scoreBuckets ?? []}
              threshold={preferences.data?.minMatchScore}
            />
          )}
        </Card>
      </div>

      <div style={{ marginTop: 22 }}>
        <SectionTitle
          action={
            <Link
              to="/applications"
              style={{
                fontSize: 12,
                color: 'var(--text-accent)',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
              }}
            >
              View all <Icon name="chevron-right" size={13} />
            </Link>
          }
        >
          Recent activity
        </SectionTitle>

        <Card padding={0}>
          {recent.loading ? (
            <Loading />
          ) : recent.data?.length ? (
            <Table>
              <thead>
                <tr>
                  <Th>Job</Th>
                  <Th>Status</Th>
                  <Th>Fit</Th>
                  <Th align="right">When</Th>
                </tr>
              </thead>
              <tbody>
                {recent.data.map((application) => (
                  <tr key={application._id} className="mv-row-hover">
                    <Td style={{ maxWidth: 320 }}>
                      <div
                        className="mv-truncate"
                        style={{ fontWeight: 600, color: 'var(--text-strong)' }}
                      >
                        {application.title}
                      </div>
                      <div
                        className="mv-truncate"
                        style={{ fontSize: 12, color: 'var(--text-subtle)' }}
                      >
                        {application.companyName || 'Unknown company'}
                        {application.location ? ` · ${application.location}` : ''}
                      </div>
                    </Td>
                    <Td>
                      <ApplicationStatusBadge status={application.status} />
                    </Td>
                    <Td>
                      <ScoreBar score={application.matchScore} width={62} />
                    </Td>
                    <Td align="right" style={{ color: 'var(--text-subtle)', fontSize: 12.5 }}>
                      {formatRelative(application.submittedAt ?? application.createdAt)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <EmptyState
              title="Nothing here yet"
              body="Start a run from the Chrome extension's side panel and every job it looks at will appear here."
            />
          )}
        </Card>
      </div>

      {preferences.data?.roles.length ? (
        <div style={{ marginTop: 22 }}>
          <SectionTitle
            action={
              <Link
                to="/preferences"
                style={{ fontSize: 11.5, color: 'var(--text-accent)', fontWeight: 600 }}
              >
                Edit
              </Link>
            }
          >
            Currently searching
          </SectionTitle>
          <Card>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {preferences.data.roles.map((role) => (
                <Badge key={role} tone="brand">
                  {role}
                </Badge>
              ))}
              {preferences.data.locations.map((location) => (
                <Badge key={location} tone="neutral">
                  {location}
                </Badge>
              ))}
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
