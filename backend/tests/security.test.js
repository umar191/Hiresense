// backend/tests/security.test.js
// API-level checks for authentication, resume ownership and upload handling.
// Prisma, Gemini and the file parser are mocked, so no database or API key is needed.

import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';

// ─── In-memory fake database ──────────────────────────────────────────────────
const db = { users: [], resumes: [], analyses: [] };
let nextId = 1;
const matches = (row, where = {}) => Object.entries(where).every(([k, v]) => row[k] === v);

const fakePrisma = {
  user: {
    findUnique: jest.fn(async ({ where }) => db.users.find((u) => matches(u, where)) || null),
  },
  resume: {
    findFirst: jest.fn(async ({ where }) => db.resumes.find((r) => matches(r, where)) || null),
    findMany: jest.fn(async ({ where }) =>
      db.resumes.filter((r) => matches(r, where)).map((r) => ({ ...r, analyses: [] }))
    ),
    create: jest.fn(async ({ data }) => {
      const row = { id: `r${nextId++}`, version: 1, structuredData: null, ...data };
      db.resumes.push(row);
      return row;
    }),
    update: jest.fn(async ({ where, data }) => {
      const row = db.resumes.find((r) => r.id === where.id);
      Object.assign(row, { ...data, version: data.version ? row.version + 1 : row.version });
      return row;
    }),
  },
  analysis: {
    findFirst: jest.fn(async ({ where }) => db.analyses.find((a) => matches(a, where)) || null),
    count: jest.fn(async ({ where }) => db.analyses.filter((a) => a.createdAt >= where.createdAt.gte).length),
    create: jest.fn(async ({ data }) => {
      const row = { id: `a${nextId++}`, createdAt: new Date(), ...data };
      db.analyses.push(row);
      return row;
    }),
  },
};

const analyzeResume = jest.fn(async () => ({ analysis: { overall_score: 80 }, structured_resume: {} }));
const critiqueAnalysis = jest.fn(async () => ({ confidence_score: 70 }));
const extractTextFromFile = jest.fn(async () => 'Parsed resume text');

jest.unstable_mockModule('../src/db/prisma.js', () => ({ prisma: fakePrisma }));
jest.unstable_mockModule('../src/services/gemini.js', () => ({ analyzeResume, critiqueAnalysis }));
jest.unstable_mockModule('../src/services/parser.js', () => ({ extractTextFromFile }));

const { default: request } = await import('supertest');
const { createApp } = await import('../src/app.js');
const app = createApp();

// ─── Fixtures ─────────────────────────────────────────────────────────────────
const alice = { id: 'u-alice', email: 'alice@example.com' };
const bob = { id: 'u-bob', email: 'bob@example.com' };
const tokenFor = (user) => jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
const auth = (user) => ({ Authorization: `Bearer ${tokenFor(user)}` });

let aliceResume;

beforeEach(() => {
  db.users = [alice, bob];
  db.resumes = [];
  db.analyses = [];
  aliceResume = { id: 'r-alice', userId: alice.id, originalName: 'alice.pdf', parsedText: 'Alice resume', version: 1 };
  db.resumes.push(aliceResume);
  db.analyses.push({ id: 'a-alice', resumeId: aliceResume.id, atsScore: 77 });
  jest.clearAllMocks();
});

// ─── Authentication ───────────────────────────────────────────────────────────
describe('authentication', () => {
  it('rejects requests without a token', async () => {
    const res = await request(app).get('/api/resume/history');
    expect(res.status).toBe(401);
  });

  it('rejects unsigned ("alg: none") tokens', async () => {
    const forged = jwt.sign({ userId: alice.id }, null, { algorithm: 'none' });
    const res = await request(app).get('/api/resume/history').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it('rejects tokens signed with a different secret', async () => {
    const forged = jwt.sign({ userId: alice.id }, 'some-other-secret-that-is-long-enough!!');
    const res = await request(app).get('/api/resume/history').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });
});

// ─── Ownership: Bob must never see or change Alice's resume ───────────────────
describe('resume ownership', () => {
  it('lets the owner read their resume', async () => {
    const res = await request(app).get(`/api/resume/${aliceResume.id}`).set(auth(alice));
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(aliceResume.id);
  });

  it.each([
    ['GET', (id) => `/api/resume/${id}`],
    ['GET', (id) => `/api/resume/analysis/${id}`],
  ])('returns 404 for %s %s on another user\'s resume', async (_method, path) => {
    const res = await request(app).get(path(aliceResume.id)).set(auth(bob));
    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).not.toContain('Alice resume');
  });

  it('does not let another user update the resume', async () => {
    const res = await request(app)
      .put(`/api/resume/update/${aliceResume.id}`)
      .set(auth(bob))
      .send({ structuredData: { basics: { name: 'Hacked' } } });
    expect(res.status).toBe(404);
    expect(aliceResume.structuredData).toBeUndefined();
  });

  it('does not run (or bill) AI analysis on another user\'s resume', async () => {
    const res = await request(app).post(`/api/resume/analyze/${aliceResume.id}`).set(auth(bob));
    expect(res.status).toBe(404);
    expect(analyzeResume).not.toHaveBeenCalled();
  });

  it('does not run JD matching on another user\'s resume', async () => {
    const res = await request(app)
      .post(`/api/resume/match/${aliceResume.id}`)
      .set(auth(bob))
      .send({ jobDescription: 'x'.repeat(60) });
    expect(res.status).toBe(404);
    expect(analyzeResume).not.toHaveBeenCalled();
  });

  it('only lists the caller\'s own resumes in history', async () => {
    const res = await request(app).get('/api/resume/history').set(auth(bob));
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

// ─── Input validation ─────────────────────────────────────────────────────────
describe('input validation', () => {
  it('rejects structuredData that is not an object', async () => {
    const res = await request(app)
      .put(`/api/resume/update/${aliceResume.id}`)
      .set(auth(alice))
      .send({ structuredData: 'not-an-object' });
    expect(res.status).toBe(400);
  });

  it('rejects a job description that is too short', async () => {
    const res = await request(app)
      .post(`/api/resume/match/${aliceResume.id}`)
      .set(auth(alice))
      .send({ jobDescription: 'too short' });
    expect(res.status).toBe(400);
  });
});

// ─── Daily AI budget ──────────────────────────────────────────────────────────
describe('daily AI limit', () => {
  afterEach(() => {
    delete process.env.AI_DAILY_LIMIT;
  });

  it('runs the analysis while under the daily limit', async () => {
    process.env.AI_DAILY_LIMIT = '5';
    const res = await request(app).post(`/api/resume/analyze/${aliceResume.id}`).set(auth(alice));
    expect(res.status).toBe(200);
    expect(analyzeResume).toHaveBeenCalledTimes(1);
  });

  it('returns 429 without calling Gemini once today\'s limit is used up', async () => {
    process.env.AI_DAILY_LIMIT = '2';
    db.analyses.push({ id: 'a1', resumeId: 'x', createdAt: new Date() }, { id: 'a2', resumeId: 'x', createdAt: new Date() });
    const res = await request(app).post(`/api/resume/analyze/${aliceResume.id}`).set(auth(alice));
    expect(res.status).toBe(429);
    expect(analyzeResume).not.toHaveBeenCalled();
  });

  it('does not count analyses from previous days', async () => {
    process.env.AI_DAILY_LIMIT = '1';
    db.analyses.push({ id: 'old', resumeId: 'x', createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) });
    const res = await request(app)
      .post(`/api/resume/match/${aliceResume.id}`)
      .set(auth(alice))
      .send({ jobDescription: 'x'.repeat(60) });
    expect(res.status).toBe(200);
  });
});

// ─── Uploads ──────────────────────────────────────────────────────────────────
describe('uploads', () => {
  it('accepts a PDF, stores only extracted text and no file path', async () => {
    const res = await request(app)
      .post('/api/resume/upload')
      .set(auth(alice))
      .attach('resume', Buffer.from('%PDF-1.4 fake'), { filename: 'cv.pdf', contentType: 'application/pdf' });
    expect(res.status).toBe(201);
    const created = fakePrisma.resume.create.mock.calls[0][0].data;
    expect(created.parsedText).toBe('Parsed resume text');
    expect(created.fileUrl).toBeUndefined();
  });

  it('strips NUL characters that Postgres cannot store', async () => {
    extractTextFromFile.mockResolvedValueOnce('Jane\u0000 Doe ₹5 lakh');
    const res = await request(app)
      .post('/api/resume/upload')
      .set(auth(alice))
      .attach('resume', Buffer.from('%PDF-1.4 fake'), { filename: 'cv.pdf', contentType: 'application/pdf' });
    expect(res.status).toBe(201);
    expect(fakePrisma.resume.create.mock.calls[0][0].data.parsedText).toBe('Jane Doe ₹5 lakh');
  });

  it('rejects unsupported file types', async () => {
    const res = await request(app)
      .post('/api/resume/upload')
      .set(auth(alice))
      .attach('resume', Buffer.from('MZ'), { filename: 'virus.exe', contentType: 'application/x-msdownload' });
    expect(res.status).toBe(400);
  });

  it('rejects files over 5 MB', async () => {
    const big = Buffer.alloc(5 * 1024 * 1024 + 1, 'a');
    const res = await request(app)
      .post('/api/resume/upload')
      .set(auth(alice))
      .attach('resume', big, { filename: 'big.pdf', contentType: 'application/pdf' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/too large/i);
  });

  it('does not serve an /uploads folder publicly', async () => {
    const res = await request(app).get('/uploads/resume-123.pdf');
    expect(res.status).toBe(404);
  });
});

describe('health', () => {
  it('responds on /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });
});
