import { useEffect, useState } from 'react';
import {
  Badge,
  Banner,
  Button,
  Card,
  ChipInput,
  Field,
  Input,
  Loading,
  PageHeader,
  PillGroup,
  SectionTitle,
  Select,
  Textarea,
  Toggle,
} from '../components/ui';
import { Icon } from '../components/ui/Icon';
import { api } from '../lib/api';
import { useAsync } from '../lib/hooks';
import type {
  EmploymentType,
  ExperienceLevel,
  Preference as PreferenceModel,
  SearchPlan,
  WorkMode,
} from '../lib/types';

const WORK_MODES: WorkMode[] = ['onsite', 'remote', 'hybrid'];
const EMPLOYMENT_TYPES: EmploymentType[] = [
  'full-time',
  'part-time',
  'contract',
  'temporary',
  'internship',
];
const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'internship',
  'entry',
  'associate',
  'mid-senior',
  'director',
  'executive',
];

/**
 * Search preferences.
 *
 * Edits are held locally and saved explicitly rather than auto-saved per
 * keystroke — a half-typed job role would otherwise become a live filter and
 * change what the next run applies to.
 */
export function Preferences() {
  const remote = useAsync<PreferenceModel>(() => api.preferences());
  const [draft, setDraft] = useState<PreferenceModel | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<SearchPlan | null>(null);

  useEffect(() => {
    if (remote.data) setDraft(remote.data);
  }, [remote.data]);

  if (remote.loading || !draft) return <Loading />;

  const dirty = JSON.stringify(draft) !== JSON.stringify(remote.data);

  const patch = <K extends keyof PreferenceModel>(key: K, value: PreferenceModel[K]) => {
    setDraft({ ...draft, [key]: value });
    setSaved(false);
  };

  const toggleIn = <T extends string>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const save = async () => {
    setSaving(true);
    setError(null);

    try {
      const { _id, ...body } = draft;
      void _id;
      const updated = await api.updatePreferences(body);
      remote.setData(updated);
      setDraft(updated);
      setSaved(true);
      setPlan(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mv-fade" style={{ paddingBottom: 72 }}>
      <PageHeader
        title="Preferences"
        subtitle="What the extension searches for, and how carefully it applies."
        actions={
          <Button
            variant="secondary"
            iconLeft={<Icon name="target" size={15} />}
            onClick={() => void api.searchPlan().then(setPlan).catch(() => setPlan(null))}
          >
            Preview search plan
          </Button>
        }
      />

      {error ? <Banner tone="danger" onDismiss={() => setError(null)}>{error}</Banner> : null}
      {saved ? <Banner tone="success" onDismiss={() => setSaved(false)}>Preferences saved.</Banner> : null}

      {plan ? (
        <Card style={{ marginBottom: 16 }}>
          <SectionTitle action={
            <button
              type="button"
              onClick={() => setPlan(null)}
              style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 12, color: 'var(--text-accent)' }}
            >
              Hide
            </button>
          }>
            Search plan — {plan.searches.length} search{plan.searches.length === 1 ? '' : 'es'} per run
          </SectionTitle>
          {plan.searches.length ? (
            <ol style={{ margin: 0, paddingLeft: 20, fontSize: 12.5, lineHeight: 1.7 }}>
              {plan.searches.map((search) => (
                <li key={search.url}>
                  <strong>{search.role}</strong>
                  {search.location ? ` in ${search.location}` : ''}{' '}
                  <a
                    href={search.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--text-accent)' }}
                  >
                    open on LinkedIn
                  </a>
                </li>
              ))}
            </ol>
          ) : (
            <p style={{ fontSize: 13, color: 'var(--text-subtle)', margin: 0 }}>
              Nothing to search — add at least one job role below.
            </p>
          )}
        </Card>
      ) : null}

      <div
        className="mv-autogrid"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16, alignItems: 'start' }}
      >
        <Card>
          <SectionTitle>What to search for</SectionTitle>

          <Field label="Job roles" hint="One LinkedIn search runs per role × location. Press Enter to add.">
            <ChipInput
              values={draft.roles}
              placeholder="Backend Engineer"
              onChange={(next) => patch('roles', next)}
            />
          </Field>

          <Field label="Locations" hint="Leave empty to search without a location filter.">
            <ChipInput
              values={draft.locations}
              placeholder="London, United Kingdom"
              onChange={(next) => patch('locations', next)}
            />
          </Field>

          <Field label="Posted within">
            <Select
              value={draft.postedWithinHours}
              onChange={(event) => patch('postedWithinHours', Number(event.target.value))}
            >
              <option value={24}>Past 24 hours</option>
              <option value={72}>Past 3 days</option>
              <option value={168}>Past week</option>
              <option value={720}>Past month</option>
            </Select>
          </Field>
        </Card>

        <Card>
          <SectionTitle>Filters</SectionTitle>

          <Field label="Work mode">
            <PillGroup
              options={WORK_MODES}
              selected={draft.workModes}
              onToggle={(value) => patch('workModes', toggleIn(draft.workModes, value))}
            />
          </Field>

          <Field label="Employment type">
            <PillGroup
              options={EMPLOYMENT_TYPES}
              selected={draft.employmentTypes}
              onToggle={(value) => patch('employmentTypes', toggleIn(draft.employmentTypes, value))}
            />
          </Field>

          <Field label="Experience level">
            <PillGroup
              options={EXPERIENCE_LEVELS}
              selected={draft.experienceLevels}
              onToggle={(value) => patch('experienceLevels', toggleIn(draft.experienceLevels, value))}
            />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
            <Field label="Minimum salary">
              <Input
                type="number"
                min={0}
                value={draft.minSalary}
                onChange={(event) => patch('minSalary', Number(event.target.value))}
              />
            </Field>
            <Field label="Currency">
              <Input
                value={draft.currency}
                maxLength={5}
                onChange={(event) => patch('currency', event.target.value.toUpperCase())}
              />
            </Field>
          </div>
        </Card>

        <Card>
          <SectionTitle>Never apply to</SectionTitle>

          <Field label="Companies" hint="Matched anywhere in the company name, case-insensitive.">
            <ChipInput
              values={draft.blockedCompanies}
              placeholder="Acme Corp"
              onChange={(next) => patch('blockedCompanies', next)}
            />
          </Field>

          <Field
            label="Keywords"
            hint="Skips the posting if its title or description contains any of these."
          >
            <ChipInput
              values={draft.blockedKeywords}
              placeholder="unpaid"
              onChange={(next) => patch('blockedKeywords', next)}
            />
          </Field>
        </Card>

        <Card>
          <SectionTitle>Résumé &amp; answers</SectionTitle>

          <Toggle
            checked={draft.tailorResumePerJob}
            onChange={(next) => patch('tailorResumePerJob', next)}
            label="Tailor a résumé per job"
            hint="Rewrites your CV for each posting and scores the fit. Off means your CV is uploaded as-is."
          />

          <Field
            label={`Minimum match score — ${draft.minMatchScore}`}
            hint="Jobs scoring below this are skipped instead of applied to."
          >
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={draft.minMatchScore}
              disabled={!draft.tailorResumePerJob}
              onChange={(event) => patch('minMatchScore', Number(event.target.value))}
              style={{ width: '100%', accentColor: 'var(--mv-orange)' }}
            />
          </Field>

          <Toggle
            checked={draft.requiresVisaSponsorship}
            onChange={(next) => patch('requiresVisaSponsorship', next)}
            label="I need visa sponsorship"
            hint="Used verbatim when a form asks about work authorisation."
          />

          <Field label="Countries where you can work">
            <ChipInput
              values={draft.countriesWithWorkRights}
              placeholder="United Kingdom"
              onChange={(next) => patch('countriesWithWorkRights', next)}
            />
          </Field>

          <Field
            label="Extra context for answers"
            hint="Notice period, relocation, salary expectations — anything the AI shouldn't have to guess."
          >
            <Textarea
              value={draft.answerContext}
              rows={4}
              placeholder="I have a 1 month notice period. I'm open to relocating within the EU."
              onChange={(event) => patch('answerContext', event.target.value)}
            />
          </Field>
        </Card>

        <Card>
          <SectionTitle>Pacing</SectionTitle>

          <Field label="Max applications per run">
            <Input
              type="number"
              min={1}
              max={200}
              value={draft.maxApplicationsPerRun}
              onChange={(event) => patch('maxApplicationsPerRun', Number(event.target.value))}
            />
          </Field>

          <Field
            label="Delay between actions"
            hint="±35% jitter is added on top. Below about 1.5s the activity starts to look automated."
          >
            <Select
              value={draft.actionDelayMs}
              onChange={(event) => patch('actionDelayMs', Number(event.target.value))}
            >
              <option value={1000}>Fast — 1.0s</option>
              <option value={1500}>Normal — 1.5s</option>
              <option value={2500}>Careful — 2.5s</option>
              <option value={4000}>Very careful — 4.0s</option>
            </Select>
          </Field>

          <Banner tone="neutral">
            <strong>Why this matters:</strong> LinkedIn restricts accounts that behave like bots.
            The safest settings are a slower delay and a run cap you'd plausibly hit by hand.
          </Banner>
        </Card>
      </div>

      {/* Save bar — sticky so it stays reachable on a long form. */}
      <div
        style={{
          position: 'sticky',
          bottom: 0,
          marginTop: 20,
          padding: '14px 16px',
          background: 'var(--surface-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-md)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
          {dirty ? (
            <Badge tone="warning">Unsaved changes</Badge>
          ) : (
            'All changes saved.'
          )}
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button
            variant="secondary"
            disabled={!dirty}
            onClick={() => {
              if (remote.data) setDraft(remote.data);
              setSaved(false);
            }}
          >
            Discard
          </Button>
          <Button variant="brand" loading={saving} disabled={!dirty} onClick={save}>
            Save preferences
          </Button>
        </div>
      </div>
    </div>
  );
}
