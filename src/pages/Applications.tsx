import { useMemo, useState } from 'react';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  Loading,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Table,
  Td,
  Th,
} from '../components/ui';
import { Icon } from '../components/ui/Icon';
import { ApplicationStatusBadge, ScoreBar } from '../components/ui/StatusBadge';
import { StatGrid, StatTile } from '../components/ui/StatTile';
import { api, downloadFile } from '../lib/api';
import { formatDateTime, formatRelative } from '../lib/format';
import { useAsync, useDebounced } from '../lib/hooks';
import type { Application, ApplicationStats, Resume } from '../lib/types';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'needs-review', label: 'Needs review' },
  { value: 'skipped', label: 'Skipped' },
  { value: 'failed', label: 'Failed' },
  { value: 'in-progress', label: 'In progress' },
];

const PAGE_SIZE = 12;

export function Applications() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Application | null>(null);

  const debouncedSearch = useDebounced(search);

  const stats = useAsync<ApplicationStats>(() => api.stats());
  const applications = useAsync<Application[]>(
    () => api.listApplications({ limit: 200, status: status || undefined }),
    [status],
  );

  // Search and paging are client-side: the API already caps the result set at
  // 200, which is well under the point where filtering in the browser hurts.
  const filtered = useMemo(() => {
    const needle = debouncedSearch.trim().toLowerCase();
    if (!needle) return applications.data ?? [];

    return (applications.data ?? []).filter((application) =>
      `${application.title} ${application.companyName} ${application.location} ${application.searchRole}`
        .toLowerCase()
        .includes(needle),
    );
  }, [applications.data, debouncedSearch]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="mv-fade">
      <PageHeader
        title="Applications"
        subtitle="Every job the extension has looked at, and what it decided."
        actions={
          <Button
            variant="secondary"
            iconLeft={<Icon name="refresh" size={15} />}
            onClick={() => {
              void applications.reload();
              void stats.reload();
            }}
          >
            Refresh
          </Button>
        }
      />

      {applications.error ? <Banner tone="danger">{applications.error}</Banner> : null}

      <StatGrid min={168}>
        <StatTile label="Total reviewed" value={stats.data?.total ?? '—'} />
        <StatTile
          label="Submitted"
          value={stats.data?.submitted ?? '—'}
          accent="var(--mv-success)"
        />
        <StatTile label="Skipped" value={stats.data?.skipped ?? '—'} />
        <StatTile
          label="Failed"
          value={stats.data?.failed ?? '—'}
          accent={stats.data?.failed ? 'var(--mv-danger)' : undefined}
        />
      </StatGrid>

      <Card padding={0} style={{ marginTop: 16 }}>
        <div
          className="mv-autogrid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) 190px',
            gap: 10,
            padding: 14,
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <SearchInput
            value={search}
            onChange={(next) => {
              setSearch(next);
              setPage(1);
            }}
            placeholder="Search by job title, company, or location…"
          />
          <Select
            value={status}
            aria-label="Filter by status"
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            {STATUS_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        {applications.loading ? (
          <Loading />
        ) : visible.length ? (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Job</Th>
                  <Th>Status</Th>
                  <Th width={130}>Fit score</Th>
                  <Th>Searched as</Th>
                  <Th align="right">When</Th>
                  <Th width={44} />
                </tr>
              </thead>
              <tbody>
                {visible.map((application) => (
                  <tr
                    key={application._id}
                    className="mv-row-hover"
                    onClick={() => setSelected(application)}
                    style={{ cursor: 'pointer' }}
                  >
                    <Td style={{ maxWidth: 300 }}>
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
                      <ScoreBar score={application.matchScore} />
                    </Td>
                    <Td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                      {application.searchRole || '—'}
                    </Td>
                    <Td align="right" style={{ fontSize: 12.5, color: 'var(--text-subtle)' }}>
                      {formatRelative(application.submittedAt ?? application.createdAt)}
                    </Td>
                    <Td align="right">
                      <Icon name="chevron-right" size={15} color="var(--text-disabled)" />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>

            <div style={{ padding: '0 14px 12px' }}>
              <Pagination
                page={safePage}
                pageCount={pageCount}
                total={filtered.length}
                pageSize={PAGE_SIZE}
                onPage={setPage}
              />
            </div>
          </>
        ) : (
          <EmptyState
            title={search || status ? 'Nothing matches those filters' : 'No applications yet'}
            body={
              search || status
                ? 'Try clearing the search box or picking a different status.'
                : 'Start a run from the Chrome extension and results will land here.'
            }
          />
        )}
      </Card>

      <ApplicationDetail application={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function ApplicationDetail({
  application,
  onClose,
}: {
  application: Application | null;
  onClose: () => void;
}) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resume = useAsync<Resume | null>(
    () => (application?.resumeId ? api.resume(application.resumeId) : Promise.resolve(null)),
    [application?.resumeId],
  );

  if (!application) return null;

  const download = async () => {
    if (!application.resumeId) return;
    setDownloading(true);
    setError(null);
    try {
      await downloadFile(`/resumes/${application.resumeId}/download`, 'resume.pdf');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal open title={application.title} onClose={onClose} width={560}>
      {error ? <Banner tone="danger">{error}</Banner> : null}

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
        <ApplicationStatusBadge status={application.status} />
        {application.matchScore ? <ScoreBar score={application.matchScore} /> : null}
        {application.jobUrl ? (
          <a
            href={application.jobUrl}
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 12.5,
              color: 'var(--text-accent)',
              fontWeight: 600,
              marginLeft: 'auto',
            }}
          >
            Open on LinkedIn <Icon name="external" size={13} />
          </a>
        ) : null}
      </div>

      <DetailRow label="Company" value={application.companyName || '—'} />
      <DetailRow label="Location" value={application.location || '—'} />
      <DetailRow
        label="Work type"
        value={[application.workMode, application.employmentType].filter(Boolean).join(' · ') || '—'}
      />
      <DetailRow label="Searched as" value={application.searchRole || '—'} />
      <DetailRow label="First seen" value={formatDateTime(application.createdAt)} />
      <DetailRow label="Submitted" value={formatDateTime(application.submittedAt)} />

      {application.statusReason ? (
        <div style={{ marginTop: 14 }}>
          <div className="mv-eyebrow" style={{ marginBottom: 5 }}>
            Why
          </div>
          <div
            style={{
              fontSize: 13,
              lineHeight: 1.55,
              color: 'var(--text-body)',
              background: 'var(--surface-sunken)',
              borderRadius: 'var(--radius-md)',
              padding: '10px 12px',
            }}
          >
            {application.statusReason}
          </div>
        </div>
      ) : null}

      {resume.data ? (
        <div style={{ marginTop: 18 }}>
          <div className="mv-eyebrow" style={{ marginBottom: 8 }}>
            Tailored résumé
          </div>

          {resume.data.reasoning ? (
            <p style={{ fontSize: 13, lineHeight: 1.55, margin: '0 0 10px', color: 'var(--text-muted)' }}>
              {resume.data.reasoning}
            </p>
          ) : null}

          {resume.data.matchedKeywords.length ? (
            <KeywordRow label="Matched" tone="success" keywords={resume.data.matchedKeywords} />
          ) : null}
          {resume.data.missingKeywords.length ? (
            <KeywordRow label="Missing" tone="danger" keywords={resume.data.missingKeywords} />
          ) : null}

          <Button
            variant="secondary"
            size="sm"
            loading={downloading}
            iconLeft={<Icon name="download" size={14} />}
            onClick={download}
            style={{ marginTop: 12 }}
          >
            Download {resume.data.fileName}
          </Button>
        </div>
      ) : null}
    </Modal>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 16,
        padding: '8px 0',
        borderBottom: '1px solid var(--border-subtle)',
        fontSize: 13,
      }}
    >
      <span style={{ color: 'var(--text-subtle)' }}>{label}</span>
      <span style={{ color: 'var(--text-strong)', fontWeight: 500, textAlign: 'right' }}>{value}</span>
    </div>
  );
}

function KeywordRow({
  label,
  tone,
  keywords,
}: {
  label: string;
  tone: 'success' | 'danger';
  keywords: string[];
}) {
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ fontSize: 11.5, color: 'var(--text-subtle)', marginBottom: 5 }}>{label}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
        {keywords.map((keyword) => (
          <Badge key={keyword} tone={tone}>
            {keyword}
          </Badge>
        ))}
      </div>
    </div>
  );
}
