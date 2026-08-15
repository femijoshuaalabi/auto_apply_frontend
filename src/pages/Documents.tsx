import { useRef, useState } from 'react';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  Loading,
  Modal,
  PageHeader,
  Table,
  Td,
  Th,
} from '../components/ui';
import { Icon } from '../components/ui/Icon';
import { CvStatusBadge } from '../components/ui/StatusBadge';
import { api, downloadFile } from '../lib/api';
import { formatBytes, formatRelative } from '../lib/format';
import { useAsync } from '../lib/hooks';
import type { Cv } from '../lib/types';

const ACCEPT = '.pdf,.docx,.txt';
const MAX_MB = 10;

export function Documents() {
  const cvs = useAsync<Cv[]>(() => api.listCvs());
  const [uploadOpen, setUploadOpen] = useState(false);
  const [detail, setDetail] = useState<Cv | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const act = async (id: string, action: () => Promise<unknown>) => {
    setBusyId(id);
    setError(null);
    try {
      await action();
      await cvs.reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mv-fade">
      <PageHeader
        title="CVs & Profiles"
        subtitle="Your source CVs. Every tailored résumé is rewritten from the primary one."
        actions={
          <Button
            variant="brand"
            iconLeft={<Icon name="plus" size={15} />}
            onClick={() => setUploadOpen(true)}
          >
            Upload CV
          </Button>
        }
      />

      {error ? <Banner tone="danger" onDismiss={() => setError(null)}>{error}</Banner> : null}
      {cvs.error ? <Banner tone="danger">{cvs.error}</Banner> : null}

      <Card padding={0}>
        {cvs.loading ? (
          <Loading />
        ) : cvs.data?.length ? (
          <Table>
            <thead>
              <tr>
                <Th>Document</Th>
                <Th>Extracted profile</Th>
                <Th width={110}>Status</Th>
                <Th align="right">Updated</Th>
                <Th align="right" width={190}>
                  Actions
                </Th>
              </tr>
            </thead>
            <tbody>
              {cvs.data.map((cv) => (
                <tr key={cv._id} className="mv-row-hover">
                  <Td style={{ maxWidth: 240 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      <span style={{ color: 'var(--text-disabled)' }}>
                        <Icon name="document" size={17} />
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div
                          className="mv-truncate"
                          style={{ fontWeight: 600, color: 'var(--text-strong)' }}
                        >
                          {cv.originalName}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                          {formatBytes(cv.sizeBytes)}
                        </div>
                      </div>
                    </div>
                  </Td>

                  <Td style={{ maxWidth: 280 }}>
                    {cv.parsed ? (
                      <>
                        <div className="mv-truncate" style={{ fontWeight: 500 }}>
                          {cv.parsed.fullName}
                          {cv.parsed.headline ? ` — ${cv.parsed.headline}` : ''}
                        </div>
                        <div
                          className="mv-truncate"
                          style={{ fontSize: 12, color: 'var(--text-subtle)' }}
                        >
                          {cv.parsed.yearsOfExperience
                            ? `${cv.parsed.yearsOfExperience} yrs · `
                            : ''}
                          {cv.parsed.skills.slice(0, 4).join(', ')}
                          {cv.parsed.skills.length > 4 ? ` +${cv.parsed.skills.length - 4}` : ''}
                        </div>
                      </>
                    ) : cv.status === 'failed' ? (
                      <span
                        className="mv-truncate"
                        style={{ display: 'block', fontSize: 12.5, color: 'var(--mv-danger)' }}
                      >
                        {cv.parseError || 'Extraction failed'}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-disabled)' }}>—</span>
                    )}
                  </Td>

                  <Td>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {cv.isPrimary ? <Badge tone="brand">Primary</Badge> : null}
                      <CvStatusBadge status={cv.status} />
                    </div>
                  </Td>

                  <Td align="right" style={{ fontSize: 12.5, color: 'var(--text-subtle)' }}>
                    {formatRelative(cv.updatedAt ?? cv.createdAt)}
                  </Td>

                  <Td align="right">
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      {cv.parsed ? (
                        <Button size="sm" variant="secondary" onClick={() => setDetail(cv)}>
                          View
                        </Button>
                      ) : null}

                      {!cv.isPrimary && cv.status === 'ready' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          title="Use this CV for tailoring"
                          loading={busyId === cv._id}
                          onClick={() => act(cv._id, () => api.setPrimaryCv(cv._id))}
                        >
                          Set primary
                        </Button>
                      ) : null}

                      {cv.status === 'failed' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={busyId === cv._id}
                          onClick={() => act(cv._id, () => api.reparseCv(cv._id))}
                        >
                          Retry
                        </Button>
                      ) : null}

                      <Button
                        size="sm"
                        variant="ghost"
                        title="Download original"
                        onClick={() =>
                          void downloadFile(`/cv/${cv._id}/download`, cv.originalName).catch(
                            (caught) => setError(String(caught)),
                          )
                        }
                        style={{ width: 32, padding: 0 }}
                      >
                        <Icon name="download" size={14} />
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        title="Delete"
                        loading={busyId === cv._id}
                        onClick={() => {
                          if (!confirm(`Delete "${cv.originalName}"? This cannot be undone.`)) return;
                          void act(cv._id, () => api.deleteCv(cv._id));
                        }}
                        style={{ width: 32, padding: 0, color: 'var(--mv-danger)' }}
                      >
                        <Icon name="trash" size={14} />
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <EmptyState
            title="No CV uploaded yet"
            body="AutoApply reads your CV once, then reuses the extracted profile to write a fresh résumé for every job. PDF, DOCX, or TXT."
            action={
              <Button variant="brand" onClick={() => setUploadOpen(true)}>
                Upload your CV
              </Button>
            }
          />
        )}
      </Card>

      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={() => {
          setUploadOpen(false);
          void cvs.reload();
        }}
      />

      <ProfileModal cv={detail} onClose={() => setDetail(null)} />
    </div>
  );
}

function UploadModal({
  open,
  onClose,
  onUploaded,
}: {
  open: boolean;
  onClose: () => void;
  onUploaded: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choose = (next: File | null | undefined) => {
    setError(null);
    if (!next) return;

    if (next.size > MAX_MB * 1024 * 1024) {
      setError(`That file is larger than ${MAX_MB} MB.`);
      return;
    }
    setFile(next);
  };

  const upload = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);

    try {
      const cv = await api.uploadCv(file);
      // Extraction runs inline, so a failure comes back on the record itself
      // rather than as an HTTP error.
      if (cv.status === 'failed') {
        setError(cv.parseError || 'The file uploaded but could not be read.');
        return;
      }
      setFile(null);
      onUploaded();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title="Upload CV" onClose={onClose}>
      {error ? <Banner tone="danger">{error}</Banner> : null}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        style={{ display: 'none' }}
        onChange={(event) => choose(event.target.files?.[0])}
      />

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          choose(event.dataTransfer.files?.[0]);
        }}
        style={{
          border: `1.5px dashed ${dragging ? 'var(--mv-orange)' : 'var(--border-default)'}`,
          background: dragging ? 'var(--surface-selected)' : 'var(--surface-sunken)',
          borderRadius: 'var(--radius-lg)',
          padding: '30px 20px',
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'all var(--dur-fast) var(--ease-out)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', color: 'var(--text-muted)' }}>
          <Icon name="upload" size={26} />
        </div>
        <div
          style={{
            fontWeight: 600,
            fontFamily: 'var(--font-brand)',
            fontSize: 14,
            marginTop: 10,
            color: 'var(--text-strong)',
          }}
        >
          {file ? file.name : 'Drop your CV here, or click to browse'}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-subtle)', marginTop: 4 }}>
          {file ? formatBytes(file.size) : `PDF, DOCX or TXT · up to ${MAX_MB} MB`}
        </div>
      </div>

      <p
        style={{
          fontSize: 12,
          color: 'var(--text-subtle)',
          lineHeight: 1.55,
          margin: '14px 0 0',
        }}
      >
        PDFs are read page-by-page by the AI rather than scraped, so scans and multi-column
        templates work. This takes a few seconds.
      </p>

      <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
        <Button variant="secondary" fullWidth onClick={onClose}>
          Cancel
        </Button>
        <Button variant="brand" fullWidth disabled={!file} loading={busy} onClick={upload}>
          {busy ? 'Reading…' : 'Upload'}
        </Button>
      </div>
    </Modal>
  );
}

/** Read-only view of what the AI pulled out of the document. */
function ProfileModal({ cv, onClose }: { cv: Cv | null; onClose: () => void }) {
  if (!cv?.parsed) return null;
  const profile = cv.parsed;

  return (
    <Modal open title={cv.originalName} onClose={onClose} width={620}>
      <div style={{ fontSize: 13.5, lineHeight: 1.6 }}>
        <h3 style={{ fontSize: 19 }}>{profile.fullName}</h3>
        <div style={{ color: 'var(--text-muted)' }}>{profile.headline}</div>
        <div style={{ fontSize: 12, color: 'var(--text-subtle)', marginTop: 4 }}>
          {[profile.email, profile.phone, profile.location].filter(Boolean).join('  •  ')}
        </div>

        {profile.summary ? (
          <p style={{ marginTop: 14 }}>{profile.summary}</p>
        ) : null}

        <Group title={`Skills (${profile.skills.length})`}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {profile.skills.map((skill) => (
              <Badge key={skill} tone="neutral">
                {skill}
              </Badge>
            ))}
          </div>
        </Group>

        <Group title={`Experience — ${profile.yearsOfExperience} years total`}>
          {profile.experience.map((role, index) => (
            <div key={index} style={{ marginBottom: 12 }}>
              <div style={{ fontWeight: 700, color: 'var(--text-strong)' }}>
                {role.title}
                <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}> — {role.company}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                {[role.location, `${role.startDate} – ${role.endDate}`].filter(Boolean).join('  |  ')}
              </div>
              <ul style={{ margin: '5px 0 0', paddingLeft: 18 }}>
                {role.highlights.map((highlight, position) => (
                  <li key={position}>{highlight}</li>
                ))}
              </ul>
            </div>
          ))}
        </Group>

        {profile.education.length ? (
          <Group title="Education">
            {profile.education.map((entry, index) => (
              <div key={index} style={{ marginBottom: 6 }}>
                <div style={{ fontWeight: 600 }}>
                  {[entry.degree, entry.field].filter(Boolean).join(', ')}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                  {[entry.institution, entry.endDate, entry.grade].filter(Boolean).join('  |  ')}
                </div>
              </div>
            ))}
          </Group>
        ) : null}

        {profile.certifications.length ? (
          <Group title="Certifications">
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {profile.certifications.map((certification, index) => (
                <li key={index}>
                  {certification.name}
                  {certification.issuer ? ` — ${certification.issuer}` : ''}
                </li>
              ))}
            </ul>
          </Group>
        ) : null}
      </div>
    </Modal>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginTop: 18 }}>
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
