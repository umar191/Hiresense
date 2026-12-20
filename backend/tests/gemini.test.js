// backend/tests/gemini.test.js
// Run with: npm test

import { jest } from '@jest/globals';

// ─── Mock @google/generative-ai before importing gemini.js ───────────────────
const mockGenerateContent = jest.fn();
jest.unstable_mockModule('@google/generative-ai', () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      generateContent: mockGenerateContent,
    }),
  })),
}));

// ─── Mock pdf-parse ───────────────────────────────────────────────────────────
jest.unstable_mockModule('pdf-parse/lib/pdf-parse.js', () => ({
  default: jest.fn(),
}));

const { analyzeResume } = await import('../src/services/gemini.js');
const pdfParse = (await import('pdf-parse/lib/pdf-parse.js')).default;
const { extractTextFromFile } = await import('../src/services/parser.js');

// ─── Helpers ──────────────────────────────────────────────────────────────────

const makeGeminiResponse = (payload) => ({
  response: {
    text: () => JSON.stringify(payload),
  },
});

const validGeminiPayload = {
  analysis: {
    overall_score: 78,
    ats_score: { formatting: 80, keyword_optimization: 75, readability: 82, section_strength: 70 },
    jd_match: {
      match_score: 72,
      matching_skills: ['React', 'Node.js'],
      missing_keywords: ['Docker', 'Kubernetes'],
      role_fit_summary: 'Good fit for a mid-level full-stack role.',
    },
    strengths: ['Strong project portfolio', 'Clear formatting'],
    weaknesses: ['Missing quantified achievements'],
    general_suggestions: ['Add metrics to bullet points'],
  },
  structured_resume: {
    basics: { name: 'Jane Doe', email: 'jane@example.com', phone: '555-0100', location: 'NYC', summary: 'Engineer' },
    experience: [{ company: 'Acme', role: 'Dev', startDate: '2020', endDate: '2023', bullets: ['Built things'] }],
    projects: [],
    education: [{ institution: 'MIT', degree: 'BS CS', startDate: '2016', endDate: '2020' }],
    skills: ['React', 'Node.js'],
  },
  ai_improvements: {
    summary_rewrite: 'Results-driven engineer with 3 years of experience.',
    experience_bullet_improvements: [{ original: 'Built things', improved: 'Engineered 5 microservices reducing latency by 30%' }],
    suggested_skills: ['Docker'],
    keyword_suggestions: [{ keyword: 'Docker', importance: 'high', suggested_usage: 'Mention in skills section' }],
  },
};

// ─── Tests: analyzeResume Zod validation ─────────────────────────────────────

describe('analyzeResume — Zod validation', () => {
  beforeEach(() => {
    mockGenerateContent.mockReset();
  });

  test('returns validated data for a valid Gemini response', async () => {
    mockGenerateContent.mockResolvedValue(makeGeminiResponse(validGeminiPayload));

    const result = await analyzeResume('Sample resume text');

    expect(result.analysis.overall_score).toBe(78);
    expect(result.analysis.strengths).toContain('Strong project portfolio');
    expect(result.structured_resume.basics.name).toBe('Jane Doe');
    expect(result.ai_improvements.summary_rewrite).toBeDefined();
  });

  test('throws a descriptive error when overall_score is missing', async () => {
    const invalidPayload = {
      ...validGeminiPayload,
      analysis: { ...validGeminiPayload.analysis, overall_score: undefined },
    };
    mockGenerateContent.mockResolvedValue(makeGeminiResponse(invalidPayload));

    await expect(analyzeResume('Sample resume text')).rejects.toThrow(/AI response validation failed/);
  });

  test('throws a descriptive error when overall_score is out of range', async () => {
    const invalidPayload = {
      ...validGeminiPayload,
      analysis: { ...validGeminiPayload.analysis, overall_score: 150 },
    };
    mockGenerateContent.mockResolvedValue(makeGeminiResponse(invalidPayload));

    await expect(analyzeResume('Sample resume text')).rejects.toThrow(/AI response validation failed/);
  });

  test('throws when Gemini returns non-JSON text', async () => {
    mockGenerateContent.mockResolvedValue({
      response: { text: () => 'Sorry, I cannot help with that.' },
    });

    await expect(analyzeResume('Sample resume text')).rejects.toThrow();
  });

  test('retries when Gemini returns malformed JSON, then succeeds', async () => {
    mockGenerateContent
      .mockResolvedValueOnce({ response: { text: () => '{"analysis": {"overall_score": 78 "broken": }' } })
      .mockResolvedValueOnce(makeGeminiResponse(validGeminiPayload));

    const result = await analyzeResume('Sample resume text');

    expect(result.analysis.overall_score).toBe(78);
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
  });

  test('gives a parse error (not a capacity error) when JSON stays malformed', async () => {
    mockGenerateContent.mockResolvedValue({ response: { text: () => '{"a": 1 "b": }' } });

    await expect(analyzeResume('Sample resume text')).rejects.toThrow(/AI response could not be parsed/);
  });

  test('throws a capacity error on 503 after all retries exhausted', async () => {
    const err = new Error('Service unavailable');
    err.status = 503;
    mockGenerateContent.mockRejectedValue(err);

    await expect(analyzeResume('Sample resume text')).rejects.toThrow(
      /AI service is currently at capacity/
    );
  }, 30000); // allow time for exponential backoff across all models
});

// ─── Tests: extractTextFromFile parser ───────────────────────────────────────

describe('extractTextFromFile — PDF parsing', () => {
  test('extracts text from a PDF file object', async () => {
    pdfParse.mockResolvedValue({ text: 'Extracted resume content' });

    const fakeFile = {
      mimetype: 'application/pdf',
      buffer: Buffer.from('fake-pdf-bytes'),
      path: null,
    };

    const text = await extractTextFromFile(fakeFile);
    expect(text).toBe('Extracted resume content');
    expect(pdfParse).toHaveBeenCalledWith(fakeFile.buffer);
  });

  test('throws for unsupported file types', async () => {
    const fakeFile = {
      mimetype: 'image/png',
      buffer: Buffer.from('fake-image'),
      path: null,
    };

    await expect(extractTextFromFile(fakeFile)).rejects.toThrow(/Unsupported file type/);
  });

  test('throws when both buffer and path are missing', async () => {
    const fakeFile = {
      mimetype: 'application/pdf',
      buffer: null,
      path: null,
    };

    await expect(extractTextFromFile(fakeFile)).rejects.toThrow(/buffer or path is missing/);
  });
});
