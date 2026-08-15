import { useState } from 'react';
import {
  Badge,
  Banner,
  Button,
  Card,
  Field,
  Input,
  Loading,
  PageHeader,
  SectionTitle,
  Select,
  Textarea,
  Toggle,
} from '../components/ui';
import { Icon } from '../components/ui/Icon';
import { ScoreBar } from '../components/ui/StatusBadge';
import { ResumePreview } from './Resumes';
import { api, downloadFile } from '../lib/api';
import { useAsync } from '../lib/hooks';
import type { Cv, Resume } from '../lib/types';

/**
 * Tailor a résumé for one posting by hand.
 *
 * The same endpoint the extension calls during a run, exposed for the case
 * where someone found a job themselves and wants the tailored PDF for it.
 */
export function ResumeGenerator() {
  const cvs = useAsync<Cv[]>(() => api.listCvs());

  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [cvId, setCvId] = useState('');
  const [force, setForce] = useState(false);

  const [result, setResult] = useState<Resume | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const readyCvs = (cvs.data ?? []).filter((cv) => cv.status === 'ready');

  const generate = async () => {
    if (!jobTitle.trim()) {
      setError('A job title is required — it is what the résumé is targeted at.');
      return;
    }

    setBusy(true);
    setError(null);
    setResult(null);

    try {
      setResult(
        await api.generateResume({
          jobTitle: jobTitle.trim(),
          companyName: companyName.trim() || undefined,
          jobDescription: jobDescription.trim() || undefined,
          cvId: cvId || undefined,
          force,
        }),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusy(false);
    }
  };

  const download = async () => {
    if (!result) return;
    setDownloading(true);
    try {
      await downloadFile(`/resumes/${result._id}/download`, result.fileName);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mv-fade">
      <PageHeader
        title="Tailor a résumé"
        subtitle="Paste a job description and get a résumé rewritten for it, plus an honest fit score."
      />

      {error ? <Banner tone="danger" onDismiss={() => setError(null)}>{error}</Banner> : null}

      {cvs.loading ? (
        <Loading />
      ) : !readyCvs.length ? (
        <Banner tone="warning">
          No parsed CV on file yet. Upload one under <strong>CVs &amp; Profiles</strong> first —
          tailoring rewrites your existing CV, it doesn't invent one.
        </Banner>
      ) : null}

      <div
        className="mv-autogrid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)',
          gap: 16,
          alignItems: 'start',
        }}
      >
        <Card>
          <SectionTitle>The job</SectionTitle>

          <Field label="Job title" hint="Required. The headline and summary are targeted at this.">
            <Input
              value={jobTitle}
              placeholder="Senior Backend Engineer"
              onChange={(event) => setJobTitle(event.target.value)}
            />
          </Field>

          <Field label="Company">
            <Input
              value={companyName}
              placeholder="Stripe"
              onChange={(event) => setCompanyName(event.target.value)}
            />
          </Field>

          <Field
            label="Job description"
            hint="The more of the posting you paste, the better the keyword matching and the more honest the score."
          >
            <Textarea
              value={jobDescription}
              rows={10}
              placeholder="Paste the full job description here…"
              onChange={(event) => setJobDescription(event.target.value)}
              style={{ minHeight: 200 }}
            />
          </Field>

          {readyCvs.length > 1 ? (
            <Field label="Tailor from" hint="Defaults to your primary CV.">
              <Select value={cvId} onChange={(event) => setCvId(event.target.value)}>
                <option value="">Primary CV</option>
                {readyCvs.map((cv) => (
                  <option key={cv._id} value={cv._id}>
                    {cv.originalName}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}

          <Toggle
            checked={force}
            onChange={setForce}
            label="Regenerate from scratch"
            hint="Identical postings reuse a cached résumé by default. Turn this on to force a fresh one."
          />

          <Button
            variant="brand"
            size="lg"
            fullWidth
            loading={busy}
            disabled={!readyCvs.length}
            iconLeft={<Icon name="wand" size={16} />}
            onClick={generate}
          >
            {busy ? 'Writing your résumé…' : 'Generate'}
          </Button>
        </Card>

        <Card>
          <SectionTitle>Result</SectionTitle>

          {busy ? (
            <Loading label="Reading the posting and rewriting your CV…" />
          ) : result ? (
            <div>
              <div style={{ marginBottom: 14 }}>
                <div className="mv-eyebrow" style={{ marginBottom: 6 }}>
                  Fit score
                </div>
                <ScoreBar score={result.matchScore} width={140} />
              </div>

              {result.reasoning ? (
                <p
                  style={{
                    fontSize: 13,
                    lineHeight: 1.6,
                    color: 'var(--text-body)',
                    background: 'var(--surface-sunken)',
                    borderRadius: 'var(--radius-md)',
                    padding: '11px 13px',
                    margin: '0 0 14px',
                  }}
                >
                  {result.reasoning}
                </p>
              ) : null}

              {result.matchedKeywords.length ? (
                <div style={{ marginBottom: 12 }}>
                  <div className="mv-eyebrow" style={{ marginBottom: 6 }}>
                    Matched keywords
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {result.matchedKeywords.map((keyword) => (
                      <Badge key={keyword} tone="success">
                        {keyword}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              {result.missingKeywords.length ? (
                <div style={{ marginBottom: 14 }}>
                  <div className="mv-eyebrow" style={{ marginBottom: 6 }}>
                    Not on your CV
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {result.missingKeywords.map((keyword) => (
                      <Badge key={keyword} tone="danger">
                        {keyword}
                      </Badge>
                    ))}
                  </div>
                  <p
                    style={{
                      fontSize: 11.5,
                      color: 'var(--text-subtle)',
                      lineHeight: 1.5,
                      margin: '7px 0 0',
                    }}
                  >
                    These are deliberately left out of the résumé rather than invented. They are what
                    is pulling the score down.
                  </p>
                </div>
              ) : null}

              <div style={{ display: 'flex', gap: 8 }}>
                <Button variant="secondary" onClick={() => setPreview(result._id)}>
                  Preview
                </Button>
                <Button
                  variant="primary"
                  loading={downloading}
                  iconLeft={<Icon name="download" size={15} />}
                  onClick={download}
                >
                  Download PDF
                </Button>
              </div>
            </div>
          ) : (
            <p
              style={{
                fontSize: 13,
                color: 'var(--text-subtle)',
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              Fill in the job on the left and hit Generate. Your CV gets reordered and reworded for
              that posting — nothing is invented, so anything you genuinely lack shows up as a
              missing keyword instead.
            </p>
          )}
        </Card>
      </div>

      <ResumePreview resumeId={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
