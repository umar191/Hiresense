import { fromFormValues, parseStructuredData, toFormValues } from '@/lib/resumeForm';
import type { StructuredResume } from '@/types';

const resume: StructuredResume = {
  basics: { name: 'Asha Rao', email: 'asha@example.com' },
  experience: [
    { company: 'Acme', role: 'Engineer', bullets: ['Built the API', 'Cut costs by 40%, saving ₹2 lakh'] },
  ],
  projects: [{ name: 'ATS', technologies: ['Node.js', 'Prisma'] }],
  education: [{ institution: 'IKGPTU', degree: 'B.Tech' }],
  skills: ['React', 'TypeScript'],
};

describe('resume form conversion', () => {
  it('turns list fields into editable text', () => {
    const form = toFormValues(resume);
    expect(form.experience[0].bullets).toBe('Built the API\nCut costs by 40%, saving ₹2 lakh');
    expect(form.projects[0].technologies).toBe('Node.js, Prisma');
    expect(form.skills).toBe('React, TypeScript');
    expect(form.basics.phone).toBe('');
  });

  it('round-trips back to arrays without merging bullets that contain commas', () => {
    const back = fromFormValues(toFormValues(resume));
    expect(back.experience?.[0].bullets).toEqual(['Built the API', 'Cut costs by 40%, saving ₹2 lakh']);
    expect(back.projects?.[0].technologies).toEqual(['Node.js', 'Prisma']);
    expect(back.skills).toEqual(['React', 'TypeScript']);
  });

  it('drops blank lines and stray commas', () => {
    const form = toFormValues(resume);
    form.experience[0].bullets = 'First\n\n  \nSecond\n';
    form.skills = 'Go, , Rust,';
    const back = fromFormValues(form);
    expect(back.experience?.[0].bullets).toEqual(['First', 'Second']);
    expect(back.skills).toEqual(['Go', 'Rust']);
  });

  it('reads older saved data where lists were stored as plain strings', () => {
    const legacy = {
      experience: [{ company: 'Acme', bullets: 'One\nTwo' }],
      skills: 'SQL, Python',
    } as unknown as StructuredResume;
    const form = toFormValues(legacy);
    expect(form.experience[0].bullets).toBe('One\nTwo');
    expect(form.skills).toBe('SQL, Python');
  });

  it('gives an empty form for missing data', () => {
    const form = toFormValues(null);
    expect(form.experience).toHaveLength(1);
    expect(form.skills).toBe('');
  });

  it('parses saved JSON safely', () => {
    expect(parseStructuredData('{"skills":["Go"]}')).toEqual({ skills: ['Go'] });
    expect(parseStructuredData('not json')).toBeNull();
    expect(parseStructuredData(null)).toBeNull();
  });
});
