import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { extractTextFromFile } from '../services/parser.js';
import { analyzeResume, critiqueAnalysis } from '../services/gemini.js';
import { logger } from '../services/logger.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Load a resume only if it belongs to the given user.
 * Returns null for both "doesn't exist" and "belongs to someone else", so the
 * API never reveals whether another user's resume id is valid.
 */
export const findOwnedResume = (resumeId, userId) =>
  prisma.resume.findFirst({ where: { id: resumeId, userId } });

const notFound = (res) => res.status(404).json({ error: 'Resume not found' });

const parseJson = (value, fallback) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const serializeAnalysis = (analysis) => ({
  ...analysis,
  missingKeywords: parseJson(analysis.missingKeywords, []),
  improvements: parseJson(analysis.improvements, []),
  sectionFeedback: parseJson(analysis.sectionFeedback, {}),
  improvedBullets: parseJson(analysis.improvedBullets, []),
  details: parseJson(analysis.details, null),
  critique: parseJson(analysis.critique, null),
});

/**
 * Site-wide daily cap on AI analyses, so a few users cannot use up the whole
 * free Gemini quota. Counted from the database, so it survives restarts.
 * Each analysis uses 2 Gemini requests (analysis + critique).
 */
const hasDailyAiBudget = async () => {
  const limit = Number(process.env.AI_DAILY_LIMIT) || 50;
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const used = await prisma.analysis.count({ where: { createdAt: { gte: startOfDay } } });
  return used < limit;
};

const dailyLimitReached = (res) =>
  res.status(429).json({ error: 'Daily analysis limit for this demo has been reached. Please try again tomorrow.' });

// Run both AI agents and store the result for this resume.
const runAnalysis = async (resume, jobDescription = '') => {
  const result = await analyzeResume(resume.parsedText, jobDescription);
  const critique = await critiqueAnalysis(resume.parsedText, jobDescription, result.analysis);

  const analysis = await prisma.analysis.create({
    data: {
      resumeId: resume.id,
      jobDescription: jobDescription || null,
      atsScore: result.analysis?.overall_score,
      matchScore: jobDescription
        ? result.analysis?.jd_match?.match_score ?? result.analysis?.overall_score
        : null,
      missingKeywords: JSON.stringify(result.analysis?.jd_match?.missing_keywords || []),
      improvements: JSON.stringify(result.analysis?.general_suggestions || []),
      sectionFeedback: JSON.stringify(result.analysis || {}),
      improvedBullets: JSON.stringify(result.ai_improvements?.experience_bullet_improvements || []),
      details: JSON.stringify(result),
      critique: JSON.stringify(critique),
    },
  });

  await prisma.resume.update({
    where: { id: resume.id },
    data: { structuredData: JSON.stringify(result.structured_resume || {}) },
  });

  return analysis;
};

// ─── Validation ───────────────────────────────────────────────────────────────

const JobDescriptionSchema = z
  .string({ required_error: 'Job description is required' })
  .trim()
  .min(50, 'Job description must be at least 50 characters')
  .max(10000, 'Job description must be under 10,000 characters');

const StructuredDataSchema = z.object({
  structuredData: z.record(z.unknown()),
});

const MAX_RESUME_CHARS = 30000;

// ─── Handlers ─────────────────────────────────────────────────────────────────

export const uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Postgres text columns reject NUL characters, which PDF extraction can produce.
    const parsedText = (await extractTextFromFile(req.file)).replace(/\u0000/g, '').trim();
    if (!parsedText) {
      return res.status(422).json({ error: 'No readable text found. Scanned/image-only PDFs are not supported.' });
    }

    const resume = await prisma.resume.create({
      data: {
        userId: req.user.id,
        originalName: req.file.originalname.slice(0, 255),
        parsedText: parsedText.slice(0, MAX_RESUME_CHARS),
      },
    });

    res.status(201).json(resume);
  } catch (error) {
    logger.error('Upload Error:', error);
    res.status(500).json({ error: 'Failed to upload and parse resume' });
  }
};

export const analyzeResumeContent = async (req, res) => {
  try {
    const resume = await findOwnedResume(req.params.resumeId, req.user.id);
    if (!resume) return notFound(res);
    if (!(await hasDailyAiBudget())) return dailyLimitReached(res);

    res.json(await runAnalysis(resume));
  } catch (error) {
    logger.error('Analysis Error:', error);
    res.status(502).json({ error: 'Failed to analyze resume. Please try again.' });
  }
};

export const matchWithJD = async (req, res) => {
  const validation = JobDescriptionSchema.safeParse(req.body?.jobDescription);
  if (!validation.success) {
    return res.status(400).json({ error: validation.error.errors[0].message });
  }

  try {
    const resume = await findOwnedResume(req.params.resumeId, req.user.id);
    if (!resume) return notFound(res);
    if (!(await hasDailyAiBudget())) return dailyLimitReached(res);

    res.json(await runAnalysis(resume, validation.data));
  } catch (error) {
    logger.error('Matching Error:', error);
    res.status(502).json({ error: 'Failed to match resume with JD. Please try again.' });
  }
};

export const getHistory = async (req, res) => {
  try {
    const resumes = await prisma.resume.findMany({
      where: { userId: req.user.id },
      include: { analyses: { orderBy: { createdAt: 'desc' }, take: 1 } },
      orderBy: { createdAt: 'desc' },
    });

    res.json(resumes.map((r) => ({ ...r, analyses: r.analyses.map(serializeAnalysis) })));
  } catch (error) {
    logger.error('History Fetch Error:', error);
    res.status(500).json({ error: 'Failed to fetch resume history' });
  }
};

export const getAnalysis = async (req, res) => {
  try {
    const resume = await findOwnedResume(req.params.resumeId, req.user.id);
    if (!resume) return notFound(res);

    const analysis = await prisma.analysis.findFirst({
      where: { resumeId: resume.id },
      orderBy: { createdAt: 'desc' },
    });
    if (!analysis) {
      return res.status(404).json({ error: 'Analysis not found' });
    }

    res.json(serializeAnalysis(analysis));
  } catch (error) {
    logger.error('Get Analysis Error:', error);
    res.status(500).json({ error: 'Failed to fetch analysis' });
  }
};

export const updateResumeData = async (req, res) => {
  const validation = StructuredDataSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ error: 'structuredData must be an object' });
  }

  try {
    const owned = await findOwnedResume(req.params.resumeId, req.user.id);
    if (!owned) return notFound(res);

    const resume = await prisma.resume.update({
      where: { id: owned.id },
      data: {
        structuredData: JSON.stringify(validation.data.structuredData),
        version: { increment: 1 },
      },
    });

    res.json(resume);
  } catch (error) {
    logger.error('Update Resume Error:', error);
    res.status(500).json({ error: 'Failed to update resume data' });
  }
};

export const getResume = async (req, res) => {
  try {
    const resume = await findOwnedResume(req.params.resumeId, req.user.id);
    if (!resume) return notFound(res);

    res.json(resume);
  } catch (error) {
    logger.error('Fetch Resume Error:', error);
    res.status(500).json({ error: 'Failed to fetch resume' });
  }
};
