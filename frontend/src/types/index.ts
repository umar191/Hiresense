// Shapes returned by the backend API. They mirror the Zod schemas in
// backend/src/services/gemini.js, so keep the two in sync.

export interface User {
  id: string;
  email: string;
}

export interface AtsScoreBreakdown {
  formatting?: number;
  keyword_optimization?: number;
  readability?: number;
  section_strength?: number;
}

export interface JdMatch {
  match_score?: number;
  matching_skills?: string[];
  missing_keywords?: string[];
  role_fit_summary?: string;
}

export interface AtsAnalysis {
  overall_score: number;
  ats_score?: AtsScoreBreakdown;
  jd_match?: JdMatch;
  strengths?: string[];
  weaknesses?: string[];
  general_suggestions?: string[];
}

export interface ExperienceItem {
  company?: string;
  role?: string;
  startDate?: string;
  endDate?: string;
  bullets?: string[];
}

export interface ProjectItem {
  name?: string;
  description?: string;
  technologies?: string[];
}

export interface EducationItem {
  institution?: string;
  degree?: string;
  startDate?: string;
  endDate?: string;
}

export interface StructuredResume {
  basics?: {
    name?: string;
    email?: string;
    phone?: string;
    location?: string;
    summary?: string;
  };
  experience?: ExperienceItem[];
  projects?: ProjectItem[];
  education?: EducationItem[];
  skills?: string[];
}

export interface BulletImprovement {
  original: string;
  improved: string;
}

export interface KeywordSuggestion {
  keyword: string;
  importance: 'high' | 'medium' | 'low';
  suggested_usage?: string;
}

export interface AiImprovements {
  summary_rewrite?: string;
  experience_bullet_improvements?: BulletImprovement[];
  project_improvements?: BulletImprovement[];
  suggested_skills?: string[];
  keyword_suggestions?: KeywordSuggestion[];
}

export interface AnalysisDetails {
  analysis: AtsAnalysis;
  structured_resume?: StructuredResume;
  ai_improvements?: AiImprovements;
}

export interface Critique {
  confidence_score: number;
  section_critiques?: {
    strengths?: string;
    weaknesses?: string;
    suggestions?: string;
  };
  overall_notes?: string;
}

export interface Analysis {
  id: string;
  resumeId: string;
  atsScore: number | null;
  matchScore: number | null;
  jobDescription: string | null;
  missingKeywords: string[];
  improvements: string[];
  improvedBullets: BulletImprovement[];
  details: AnalysisDetails | null;
  critique: Critique | null;
  createdAt: string;
}

export interface Resume {
  id: string;
  originalName: string;
  parsedText?: string | null;
  /** JSON string of StructuredResume saved from the editor */
  structuredData?: string | null;
  version: number;
  createdAt: string;
  analyses?: Analysis[];
}

export interface AuthResponse {
  token: string;
  user: User;
}
