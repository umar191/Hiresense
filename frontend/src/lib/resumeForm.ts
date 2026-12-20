import type { StructuredResume } from '@/types';

/**
 * The editor edits list fields as plain text (one bullet per line, comma-separated
 * technologies/skills), while the API stores them as arrays. These helpers convert
 * between the two so saved data always round-trips as arrays.
 */
export interface ResumeFormValues {
  basics: { name: string; email: string; phone: string; location: string; summary: string };
  experience: { company: string; role: string; startDate: string; endDate: string; bullets: string }[];
  projects: { name: string; description: string; technologies: string }[];
  education: { institution: string; degree: string; startDate: string; endDate: string }[];
  skills: string;
}

export const emptyResumeForm = (): ResumeFormValues => ({
  basics: { name: '', email: '', phone: '', location: '', summary: '' },
  experience: [{ company: '', role: '', startDate: '', endDate: '', bullets: '' }],
  projects: [{ name: '', description: '', technologies: '' }],
  education: [{ institution: '', degree: '', startDate: '', endDate: '' }],
  skills: '',
});

// Older saved data may hold a joined string instead of an array, so accept both.
const toList = (value: unknown, separator: RegExp): string[] => {
  if (Array.isArray(value)) return value.map(String).map((s) => s.trim()).filter(Boolean);
  if (typeof value === 'string') return value.split(separator).map((s) => s.trim()).filter(Boolean);
  return [];
};
const lines = (value: unknown) => toList(value, /\r?\n/);
const commaList = (value: unknown) => toList(value, /,/);

export const toFormValues = (resume: StructuredResume | null | undefined): ResumeFormValues => {
  const empty = emptyResumeForm();
  if (!resume) return empty;

  return {
    basics: { ...empty.basics, ...resume.basics },
    experience: resume.experience?.length
      ? resume.experience.map((e) => ({
          company: e.company ?? '',
          role: e.role ?? '',
          startDate: e.startDate ?? '',
          endDate: e.endDate ?? '',
          bullets: lines(e.bullets).join('\n'),
        }))
      : empty.experience,
    projects: resume.projects?.length
      ? resume.projects.map((p) => ({
          name: p.name ?? '',
          description: p.description ?? '',
          technologies: commaList(p.technologies).join(', '),
        }))
      : empty.projects,
    education: resume.education?.length
      ? resume.education.map((e) => ({
          institution: e.institution ?? '',
          degree: e.degree ?? '',
          startDate: e.startDate ?? '',
          endDate: e.endDate ?? '',
        }))
      : empty.education,
    skills: commaList(resume.skills).join(', '),
  };
};

export const fromFormValues = (form: ResumeFormValues): StructuredResume => ({
  basics: form.basics,
  experience: form.experience.map((e) => ({ ...e, bullets: lines(e.bullets) })),
  projects: form.projects.map((p) => ({ ...p, technologies: commaList(p.technologies) })),
  education: form.education,
  skills: commaList(form.skills),
});

/** Parse the JSON string the API stores in Resume.structuredData. */
export const parseStructuredData = (raw: string | null | undefined): StructuredResume | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as StructuredResume) : null;
  } catch {
    return null;
  }
};
