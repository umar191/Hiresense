# HireSense — AI Resume ATS Analyzer

Upload a resume (PDF or DOCX), optionally paste a job description, and get an ATS-style score, a job-match breakdown, rewritten bullet points, and a structured resume you can edit and export as PDF.

The analysis runs as a **two-agent pipeline** on Google Gemini: one agent scores the resume, a second "skeptical recruiter" agent reviews that score and flags where it is too generous. Every AI response is validated against a strict schema before it is saved.

![Node.js](https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-PostgreSQL-2D3748?logo=prisma)
![Gemini](https://img.shields.io/badge/Google-Gemini-4285F4?logo=google&logoColor=white)

<!-- Add screenshots here, e.g. ![Results page](docs/results.png) -->

---

## Features

- **ATS score** with a breakdown for formatting, keyword optimisation, readability and section strength
- **Job-description match**: match score, matching skills, missing keywords and a role-fit summary
- **Second-opinion critique**: an independent agent rates its confidence in the first analysis
- **AI rewrites**: improved experience bullets, a rewritten summary and prioritised keyword suggestions
- **Resume editor**: the resume is extracted into structured sections you can edit, save and export as a PDF
- **History dashboard** of past uploads and scores

## How it works

```mermaid
flowchart LR
    U[User] -->|PDF / DOCX + optional JD| FE[Next.js frontend]
    FE -->|JWT| API[Express API]
    API --> P[Parser<br/>pdf-parse / mammoth<br/>in memory only]
    P --> A1[Agent 1: ATS analysis<br/>Gemini]
    A1 --> V1{Zod schema<br/>validation}
    V1 --> A2[Agent 2: recruiter critique<br/>Gemini]
    A2 --> DB[(PostgreSQL via Prisma)]
    DB --> FE
```

1. The file is parsed **in memory**; only the extracted text is stored. The original file is never written to disk.
2. **Agent 1** returns the analysis, a structured version of the resume and suggested improvements as JSON. The response is validated with Zod; invalid output is rejected rather than shown.
3. **Agent 2** critiques that analysis. If it fails, a safe fallback is stored and the main analysis still succeeds.
4. Gemini runs in JSON mode. Calls fall back across models (`gemini-2.5-flash` → `gemini-flash-lite-latest` → `gemini-flash-latest`, configurable via `GEMINI_MODELS`) with exponential back-off on rate-limit and overload errors, and a retry when a model returns malformed JSON.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, TanStack Query, React Hook Form, Framer Motion, jsPDF |
| Backend | Node.js, Express, Zod, Multer, pdf-parse, mammoth |
| AI | Google Gemini (`@google/generative-ai`) |
| Data & auth | PostgreSQL, Prisma ORM, JWT, bcrypt |
| Quality | Jest, Supertest, Testing Library, ESLint |
| Deploy | Docker, Docker Compose, Render, Vercel, Neon |

## Security

| Concern | How it is handled |
|---|---|
| Access to other users' data | Every resume query is scoped to the logged-in user; other users' IDs return `404` |
| Stored personal data | Uploaded files are parsed in memory and discarded; nothing is served from disk |
| Uploads | PDF / DOCX only, 5 MB max, one file per request |
| Abuse and API cost | Rate limits: 20 AI requests per user per hour, a site-wide daily cap on analyses, 20 login attempts per 15 minutes |
| Tokens | HS256-only JWT verification, secret must be at least 32 characters |
| Input | Zod validation on auth, job descriptions and editor data; 200 KB JSON body limit |
| Headers and CORS | Helmet security headers; CORS limited to the configured frontend origin |
| Containers | Both images run as the unprivileged `node` user |

These rules are covered by an automated test suite (`backend/tests/security.test.js`).

## Getting started

### Prerequisites

- Node.js 20+
- A free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)
- A PostgreSQL database: either a free [Neon](https://neon.tech) project, or `docker compose up db` for a local one

### 1. Backend

```bash
cd backend
npm ci
cp .env.example .env          # then fill in DATABASE_URL, GEMINI_API_KEY and JWT_SECRET
npx prisma migrate deploy     # creates the tables
npm run dev                   # http://localhost:5000
```

Generate a strong `JWT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 2. Frontend

```bash
cd frontend
npm ci
npm run dev                   # http://localhost:3000
```

The frontend calls `http://localhost:5000/api` by default. To point it elsewhere, set `NEXT_PUBLIC_API_URL`.

### Or run everything with Docker

```bash
cp .env.example .env          # fill in GEMINI_API_KEY, JWT_SECRET and POSTGRES_PASSWORD
docker compose up --build
```

This starts PostgreSQL, the API and the frontend. Database migrations run automatically when the backend container starts.

## Deploying for free

| Part | Service | Free-plan notes |
|---|---|---|
| Frontend | [Vercel](https://vercel.com) Hobby | Personal, non-commercial use |
| API | [Render](https://render.com) free web service | Sleeps after 15 minutes idle; the first request then takes about a minute (the app shows a "waking up" banner) |
| Database | [Neon](https://neon.tech) free Postgres | 1 GB storage per project |
| AI | Gemini API free tier | Daily request limits vary by model; `AI_DAILY_LIMIT` keeps usage under them |

Free-plan limits change; check each provider's pricing page.

1. **Database:** create a Neon project and copy its connection string (it ends in `?sslmode=require`).
2. **API:** in Render, choose **New → Blueprint** and select this repo. `render.yaml` sets up the service; enter `DATABASE_URL`, `GEMINI_API_KEY` and `CORS_ORIGIN` when asked. Migrations run on every deploy.
3. **Frontend:** in Vercel, import the repo, set the root directory to `frontend` and add `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com/api`.
4. Set `CORS_ORIGIN` on Render to your Vercel URL, then redeploy the API.

## Environment variables (backend)

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Google Gemini API key |
| `JWT_SECRET` | Yes | At least 32 random characters |
| `DATABASE_URL` | Yes | PostgreSQL connection string, e.g. `postgresql://user:pass@host:5432/db?sslmode=require` |
| `PORT` | No | Default `5000` |
| `CORS_ORIGIN` | No | Comma-separated allowed origins. Default `http://localhost:3000` |
| `AI_REQUESTS_PER_HOUR` | No | Per-user limit for upload, analyze and match. Default `20` |
| `AI_DAILY_LIMIT` | No | Analyses per day across all users (each uses 2 Gemini requests). Default `50` |
| `GEMINI_MODELS` | No | Comma-separated models to try in order. Default `gemini-2.5-flash,gemini-flash-lite-latest,gemini-flash-latest` |

## API

All `/api/resume` routes need an `Authorization: Bearer <token>` header.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Create an account, returns a JWT |
| `POST` | `/api/auth/login` | Log in, returns a JWT |
| `POST` | `/api/resume/upload` | Upload a resume (`multipart/form-data`, field `resume`) |
| `POST` | `/api/resume/analyze/:resumeId` | General ATS analysis |
| `POST` | `/api/resume/match/:resumeId` | Analysis against a job description (`{ "jobDescription": "..." }`, 50–10,000 chars) |
| `GET` | `/api/resume/history` | Your resumes with their latest analysis |
| `GET` | `/api/resume/analysis/:resumeId` | Latest analysis for a resume |
| `GET` | `/api/resume/:resumeId` | A single resume |
| `PUT` | `/api/resume/update/:resumeId` | Save edited structured resume (`{ "structuredData": { ... } }`) |
| `GET` | `/api/health` | Health check |

## Testing

```bash
cd backend && npm test        # 31 tests: Gemini validation and retries, parsing, auth, ownership, daily AI cap, uploads
cd frontend && npm test       # 10 tests: components and resume-form conversion
cd frontend && npm run lint && npx tsc --noEmit
```

The backend tests mock Gemini and the database, so they need no API key.

## Project structure

```
backend/
  prisma/              schema and migrations
  src/
    app.js             Express app (middleware, routes)
    index.js           env validation and server start
    controllers/       auth and resume handlers
    middleware/        auth, upload, rate limits, error handler
    services/          Gemini agents, file parser, logger
  tests/               Jest + Supertest
frontend/
  src/
    app/               pages: login, register, upload, dashboard, results, editor
    components/        UI components and the AI assist sidebar
    lib/               API client, resume-form conversion
    types/             shared API types
docker-compose.yml
```

## Limitations

- Scanned or image-only PDFs are not supported yet (no OCR); the API returns a clear error for them.
- The per-user rate limiter is in memory, so it resets on restart and suits a single server. Several instances would need a shared store such as Redis. (The daily AI cap is stored in the database.)
- The JWT is kept in `localStorage`. An httpOnly cookie would be safer against XSS.
- Scores are AI estimates, not the output of any specific commercial ATS.

## Roadmap

- OCR for scanned resumes
- httpOnly cookie sessions with refresh tokens
- Delete-my-data endpoint
- Compare several resume versions against one job description
