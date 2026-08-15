/** Mirrors the NestJS API's response shapes. Hand-written so the dashboard
 *  builds without a codegen step; field names match the backend DTOs. */

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  phoneCountryCode: string;
  location: string;
  linkedinUrl: string;
  portfolioUrl: string;
  primaryCvId: string | null;
  applicationsSubmitted: number;
  lastApplicationAt: string | null;
}

export type WorkMode = 'onsite' | 'remote' | 'hybrid';
export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'temporary' | 'internship';
export type ExperienceLevel =
  | 'internship'
  | 'entry'
  | 'associate'
  | 'mid-senior'
  | 'director'
  | 'executive';

export interface Preference {
  _id: string;
  roles: string[];
  locations: string[];
  workModes: WorkMode[];
  employmentTypes: EmploymentType[];
  experienceLevels: ExperienceLevel[];
  postedWithinHours: number;
  minSalary: number;
  currency: string;
  requiresVisaSponsorship: boolean;
  countriesWithWorkRights: string[];
  blockedCompanies: string[];
  blockedKeywords: string[];
  tailorResumePerJob: boolean;
  minMatchScore: number;
  maxApplicationsPerRun: number;
  actionDelayMs: number;
  answerContext: string;
  onboardingComplete: boolean;
}

export interface SearchPlan {
  searches: Array<{ role: string; location: string; url: string }>;
  maxApplicationsPerRun: number;
  actionDelayMs: number;
  minMatchScore: number;
  tailorResumePerJob: boolean;
  blockedCompanies: string[];
  blockedKeywords: string[];
}

export type CvStatus = 'uploaded' | 'parsing' | 'ready' | 'failed';

export interface ParsedProfile {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  links: string[];
  summary: string;
  yearsOfExperience: number;
  skills: string[];
  experience: Array<{
    company: string;
    title: string;
    location: string;
    startDate: string;
    endDate: string;
    current: boolean;
    highlights: string[];
  }>;
  education: Array<{
    institution: string;
    degree: string;
    field: string;
    startDate: string;
    endDate: string;
    grade: string;
  }>;
  certifications: Array<{ name: string; issuer: string; date: string }>;
  languages: string[];
  projects: Array<{ name: string; description: string; technologies: string[] }>;
}

export interface Cv {
  _id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  status: CvStatus;
  parseError: string;
  isPrimary: boolean;
  parsed: ParsedProfile | null;
  createdAt: string;
  updatedAt: string;
}

export type ApplicationStatus =
  | 'in-progress'
  | 'submitted'
  | 'failed'
  | 'skipped'
  | 'needs-review';

export interface Application {
  _id: string;
  board: string;
  externalJobId: string;
  title: string;
  companyName: string;
  companyLogoUrl: string;
  jobUrl: string;
  location: string;
  workMode: string;
  employmentType: string;
  searchRole: string;
  status: ApplicationStatus;
  statusReason: string;
  matchScore: number;
  resumeId: string | null;
  submittedAt: string | null;
  createdAt: string;
}

export interface ApplicationStats {
  total: number;
  submitted: number;
  skipped: number;
  failed: number;
  inProgress: number;
  needsReview: number;
  submittedToday: number;
  dailyLimit: number;
  dailyRemaining: number | null;
}

export interface Timeline {
  days: number;
  series: Array<{ date: string; submitted: number; total: number }>;
  scoreBuckets: Array<{ floor: number; count: number }>;
}

export interface TailoredResumeContent {
  fullName: string;
  headline: string;
  contact: { email: string; phone: string; location: string; links: string[] };
  summary: string;
  skills: string[];
  experience: Array<{
    company: string;
    title: string;
    location: string;
    startDate: string;
    endDate: string;
    highlights: string[];
  }>;
  education: Array<{ institution: string; degree: string; field: string; endDate: string }>;
  certifications: string[];
}

export interface Resume {
  _id: string;
  cvId: string;
  jobFingerprint: string;
  jobTitle: string;
  companyName: string;
  matchScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  reasoning: string;
  fileName: string;
  sizeBytes: number;
  createdAt: string;
  /** Only present on the single-résumé endpoint; the list view omits it. */
  content?: TailoredResumeContent;
}

export interface Health {
  status: string;
  database: string;
  openai: string;
  timestamp: string;
}
