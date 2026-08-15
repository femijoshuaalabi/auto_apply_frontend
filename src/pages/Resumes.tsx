import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Table,
  Td,
  Th,
} from '../components/ui';
import { Icon } from '../components/ui/Icon';
import { ScoreBar } from '../components/ui/StatusBadge';
import { StatGrid, StatTile } from '../components/ui/StatTile';
import { api, downloadFile } from '../lib/api';
import { formatBytes, formatRelative } from '../lib/format';
import { useAsync, useDebounced } from '../lib/hooks';
import type { Resume } from '../lib/types';

const PAGE_SIZE = 10;

export function Resumes() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const debouncedSearch = useDebounced(search);
  const resumes = useAsync<Resume[]>(() => api.listResumes(200));

  const filtered = useMemo(() => {
    const needle = debouncedSearch.trim().toLowerCase();
    if (!needle) return resumes.data ?? [];
    return (resumes.data ?? []).filter((resume) =>
      `${resume.jobTitle} ${resume.companyName}`.toLowerCase().includes(needle),
    );
  }, [resumes.data, debouncedSearch]);

  const summary = useMemo(() => {
    const list = resumes.data ?? [];
    const scored = list.filter((resume) => resume.matchScore > 0);
    return {
      total: list.length,
      average: scored.length
        ? Math.round(scored.reduce((sum, resume) => sum + resume.matchScore, 0) / scored.length)
        : 0,
      strong: list.filter((resume) => resume.matchScore >= 70).length,
      gaps: list.filter((resume) => resume.missingKeywords.length > 0).length,
    };
  }, [resumes.data]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const download = async (resume: Resume) => {
    setDownloadingId(resume._id);
    setError(null);
    try {
      await downloadFile(`/resumes/${resume._id}/download`, resume.fileName);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="mv-fade">
      <PageHeader
        title="Saved résumés"
        subtitle="One tailored résumé per job the extension applied to."
        actions={
          <Button
            variant="brand"
            iconLeft={<Icon name="wand" size={15} />}
            onClick={() => navigate('/resumes/generate')}
          >
            Tailor a résumé
          </Button>
        }
      />

      {error ? <Banner tone="danger" onDismiss={() => setError(null)}>{error}</Banner> : null}
      {resumes.error ? <Banner tone="danger">{resumes.error}</Banner> : null}

      <StatGrid min={168}>
        <StatTile label="Total résumés" value={summary.total} />
        <StatTile
          label="Average fit"
          value={summary.average ? `${summary.average}%` : '—'}
          hint="Across every scored résumé"
        />
        <StatTile
          label="Strong matches"
          value={summary.strong}
          hint="Scored 70 or above"
          accent={summary.strong ? 'var(--mv-success)' : undefined}
        />
        <StatTile label="With skill gaps" value={summary.gaps} hint="Missing a required keyword" />
      </StatGrid>

      <Card padding={0} style={{ marginTop: 16 }}>
        <div style={{ padding: 14, borderBottom: '1px solid var(--border-subtle)' }}>
          <SearchInput
            value={search}
            onChange={(next) => {
              setSearch(next);
              setPage(1);
            }}
            placeholder="Search by job title or company…"
          />
        </div>

        {resumes.loading ? (
          <Loading />
        ) : visible.length ? (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Job</Th>
                  <Th width={140}>Fit score</Th>
                  <Th>Keyword coverage</Th>
                  <Th align="right">Created</Th>
                  <Th align="right" width={150}>
                    Actions
                  </Th>
                </tr>
              </thead>
              <tbody>
                {visible.map((resume) => (
                  <tr key={resume._id} className="mv-row-hover">
                    <Td style={{ maxWidth: 260 }}>
                      <div
                        className="mv-truncate"
                        style={{ fontWeight: 600, color: 'var(--text-strong)' }}
                      >
                        {resume.jobTitle}
                      </div>
                      <div
                        className="mv-truncate"
                        style={{ fontSize: 12, color: 'var(--text-subtle)' }}
                      >
                        {resume.companyName || 'No company'} · {formatBytes(resume.sizeBytes)}
                      </div>
                    </Td>
                    <Td>
                      <ScoreBar score={resume.matchScore} />
                    </Td>
                    <Td>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        <Badge tone="success">{resume.matchedKeywords.length} matched</Badge>
                        {resume.missingKeywords.length ? (
                          <Badge tone="danger">{resume.missingKeywords.length} missing</Badge>
                        ) : null}
                      </div>
                    </Td>
                    <Td align="right" style={{ fontSize: 12.5, color: 'var(--text-subtle)' }}>
                      {formatRelative(resume.createdAt)}
                    </Td>
                    <Td align="right">
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setPreview(resume._id)}
                        >
                          Preview
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={downloadingId === resume._id}
                          iconLeft={<Icon name="download" size={13} />}
                          onClick={() => download(resume)}
                        >
                          PDF
                        </Button>
                      </div>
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
            title={search ? 'Nothing matches that search' : 'No résumés yet'}
            body={
              search
                ? 'Try a different job title or company.'
                : 'Résumés are generated automatically during a run, or you can tailor one by hand.'
            }
            action={
              search ? undefined : (
                <Button variant="brand" onClick={() => navigate('/resumes/generate')}>
                  Tailor a résumé
                </Button>
              )
            }
          />
        )}
      </Card>

      <ResumePreview resumeId={preview} onClose={() => setPreview(null)} />
    </div>
  );
}

/** Renders the stored tailored content — the same text the PDF is built from. */
export function ResumePreview({
  resumeId,
  onClose,
}: {
  resumeId: string | null;
  onClose: () => void;
}) {
  const resume = useAsync<Resume | null>(
    () => (resumeId ? api.resume(resumeId) : Promise.resolve(null)),
    [resumeId],
  );

  if (!resumeId) return null;

  return (
    <Modal open title="Résumé preview" onClose={onClose} width={640}>
      {resume.loading ? <Loading /> : null}
      {resume.error ? <Banner tone="danger">{resume.error}</Banner> : null}

      {resume.data?.content ? (
        <article style={{ fontSize: 13.5, lineHeight: 1.6 }}>
          <h3 style={{ fontSize: 20 }}>{resume.data.content.fullName}</h3>
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>{resume.data.content.headline}</div>
          <div style={{ color: 'var(--text-subtle)', fontSize: 12, marginTop: 4 }}>
            {[
              resume.data.content.contact.email,
              resume.data.content.contact.phone,
              resume.data.content.contact.location,
              ...resume.data.content.contact.links,
            ]
              .filter(Boolean)
              .join('  •  ')}
          </div>

          <div
            style={{
              height: 2,
              background: 'var(--mv-orange)',
              margin: '14px 0 16px',
              borderRadius: 2,
            }}
          />

          <Section title="Professional summary">
            <p style={{ margin: 0 }}>{resume.data.content.summary}</p>
          </Section>

          <Section title="Skills">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {resume.data.content.skills.map((skill) => (
                <Badge key={skill} tone="neutral">
                  {skill}
                </Badge>
              ))}
            </div>
          </Section>

          <Section title="Experience">
            {resume.data.content.experience.map((role, index) => (
              <div key={`${role.company}-${index}`} style={{ marginBottom: 14 }}>
                <div style={{ fontWeight: 700, color: 'var(--text-strong)' }}>
                  {role.title}
                  {role.company ? (
                    <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}> — {role.company}</span>
                  ) : null}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                  {[role.location, [role.startDate, role.endDate].filter(Boolean).join(' – ')]
                    .filter(Boolean)
                    .join('  |  ')}
                </div>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                  {role.highlights.map((highlight, position) => (
                    <li key={position} style={{ marginBottom: 3 }}>
                      {highlight}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Section>

          <Section title="Education">
            {resume.data.content.education.map((entry, index) => (
              <div key={index} style={{ marginBottom: 8 }}>
                <div style={{ fontWeight: 600 }}>
                  {[entry.degree, entry.field].filter(Boolean).join(', ') || entry.institution}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                  {[entry.institution, entry.endDate].filter(Boolean).join('  |  ')}
                </div>
              </div>
            ))}
          </Section>

          {resume.data.content.certifications.length ? (
            <Section title="Certifications">
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {resume.data.content.certifications.map((certification) => (
                  <li key={certification}>{certification}</li>
                ))}
              </ul>
            </Section>
          ) : null}
        </article>
      ) : null}
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: 18 }}>
      <div
        className="mv-eyebrow"
        style={{ marginBottom: 7, paddingBottom: 4, borderBottom: '1px solid var(--border-subtle)' }}
      >
        {title}
      </div>
      {children}
    </section>
  );
}
