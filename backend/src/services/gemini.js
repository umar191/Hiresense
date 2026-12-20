import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// ─── Zod Schemas ─────────────────────────────────────────────────────────────

const AtsScoreSchema = z.object({
  formatting: z.number().min(0).max(100).optional(),
  keyword_optimization: z.number().min(0).max(100).optional(),
  readability: z.number().min(0).max(100).optional(),
  section_strength: z.number().min(0).max(100).optional(),
}).optional();

const JdMatchSchema = z.object({
  match_score: z.number().min(0).max(100).optional(),
  matching_skills: z.array(z.string()).optional(),
  missing_keywords: z.array(z.string()).optional(),
  role_fit_summary: z.string().optional(),
}).optional();

const AnalysisSchema = z.object({
  overall_score: z.number().min(0).max(100),
  ats_score: AtsScoreSchema,
  jd_match: JdMatchSchema,
  strengths: z.array(z.string()).optional(),
  weaknesses: z.array(z.string()).optional(),
  general_suggestions: z.array(z.string()).optional(),
});

const BasicsSchema = z.object({
  name: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  location: z.string().optional(),
  summary: z.string().optional(),
}).optional();

const ExperienceItemSchema = z.object({
  company: z.string().optional(),
  role: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  bullets: z.array(z.string()).optional(),
});

const ProjectItemSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  technologies: z.array(z.string()).optional(),
});

const EducationItemSchema = z.object({
  institution: z.string().optional(),
  degree: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

const StructuredResumeSchema = z.object({
  basics: BasicsSchema,
  experience: z.array(ExperienceItemSchema).optional(),
  projects: z.array(ProjectItemSchema).optional(),
  education: z.array(EducationItemSchema).optional(),
  skills: z.array(z.string()).optional(),
}).optional();

const BulletImprovementSchema = z.object({
  original: z.string(),
  improved: z.string(),
});

const KeywordSuggestionSchema = z.object({
  keyword: z.string(),
  importance: z.enum(["high", "medium", "low"]),
  suggested_usage: z.string().optional(),
});

const AiImprovementsSchema = z.object({
  summary_rewrite: z.string().optional(),
  experience_bullet_improvements: z.array(BulletImprovementSchema).optional(),
  project_improvements: z.array(BulletImprovementSchema).optional(),
  suggested_skills: z.array(z.string()).optional(),
  keyword_suggestions: z.array(KeywordSuggestionSchema).optional(),
}).optional();

const GeminiResponseSchema = z.object({
  analysis: AnalysisSchema,
  structured_resume: StructuredResumeSchema,
  ai_improvements: AiImprovementsSchema,
});

const CritiqueSchema = z.object({
  confidence_score: z.number().min(0).max(100),
  section_critiques: z.object({
    strengths: z.string().optional(),
    weaknesses: z.string().optional(),
    suggestions: z.string().optional(),
  }).optional(),
  overall_notes: z.string().optional(),
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

// Models in order of preference; later ones are fallbacks when a model is busy or retired.
// Override with GEMINI_MODELS (comma-separated) when Google retires a model.
// "gemini-flash-latest" is Google's alias for the current Flash model.
const DEFAULT_MODELS = ["gemini-2.5-flash", "gemini-flash-lite-latest", "gemini-flash-latest"];
const MODELS = (process.env.GEMINI_MODELS || "")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);
if (MODELS.length === 0) MODELS.push(...DEFAULT_MODELS);

const extractJson = (text) => {
  const startIdx = text.indexOf("{");
  const endIdx = text.lastIndexOf("}");
  if (startIdx === -1 || endIdx === -1) {
    throw new Error("AI response does not contain a valid JSON structure");
  }
  return text.substring(startIdx, endIdx + 1).trim();
};

const callGemini = async (model, prompt) => {
  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const cleanJson = extractJson(text);
  return JSON.parse(cleanJson);
};

const withRetryAndFallback = async (fn, retryCount = 0, modelIndex = 0) => {
  const selectedModel = MODELS[modelIndex] || MODELS[0];
  // JSON mode makes Gemini return strict JSON, avoiding most malformed responses.
  const model = genAI.getGenerativeModel({
    model: selectedModel,
    generationConfig: { responseMimeType: "application/json" },
  });

  try {
    return await fn(model, selectedModel);
  } catch (error) {
    const status = error.status ?? error.statusCode;

    // Malformed JSON from the model → retry once, then try the next model
    if (error instanceof SyntaxError || error.message?.startsWith("AI response does not contain")) {
      if (retryCount < 1) {
        console.log(`[${selectedModel}] returned invalid JSON. Retrying...`);
        return withRetryAndFallback(fn, retryCount + 1, modelIndex);
      } else if (modelIndex < MODELS.length - 1) {
        console.log(`[${selectedModel}] returned invalid JSON again. Falling back to ${MODELS[modelIndex + 1]}...`);
        return withRetryAndFallback(fn, 0, modelIndex + 1);
      }
      throw new Error("AI response could not be parsed. Please try again.");
    }

    // 404 = model not found on this key → skip retries, go straight to next model
    if (status === 404) {
      if (modelIndex < MODELS.length - 1) {
        console.log(`[${selectedModel}] not available (404). Falling back to ${MODELS[modelIndex + 1]}...`);
        return withRetryAndFallback(fn, 0, modelIndex + 1);
      }
      // All models exhausted
      throw error;
    }

    // 503 / 429 = busy or rate-limited → retry same model with backoff, then fall back
    if (status === 503 || status === 429) {
      if (retryCount < 2) {
        const delay = Math.pow(2, retryCount) * 1000;
        console.log(`[${selectedModel}] busy (${status}). Retrying in ${delay}ms... (${retryCount + 1}/2)`);
        await new Promise((r) => setTimeout(r, delay));
        return withRetryAndFallback(fn, retryCount + 1, modelIndex);
      } else if (modelIndex < MODELS.length - 1) {
        console.log(`[${selectedModel}] exhausted retries. Falling back to ${MODELS[modelIndex + 1]}...`);
        return withRetryAndFallback(fn, 0, modelIndex + 1);
      }
    }

    throw error;
  }
};

// ─── analyzeResume ────────────────────────────────────────────────────────────

export const analyzeResume = async (resumeText, jobDescription = "") => {
  const prompt = `
You are an expert ATS (Applicant Tracking System), senior recruiter, and professional resume writer.

Your task is to:
1. Analyze the given resume against a job description.
2. Generate a complete ATS evaluation.
3. Extract and convert the resume into a clean, structured, editable JSON format.
4. Provide actionable improvements and optimized content for editing.

STRICT RULES:
* Return ONLY valid JSON (no markdown, no explanations, no extra text).
* Do NOT hallucinate details not present in the resume.
* All scores must be between 0–100.

INPUT:
Resume:
"""
${resumeText}
"""

Job Description:
"""
${jobDescription || "Provide a general ATS analysis if no JD is provided."}
"""

OUTPUT FORMAT (STRICT JSON):
{
"analysis": {
"overall_score": number,
"ats_score": { "formatting": number, "keyword_optimization": number, "readability": number, "section_strength": number },
"jd_match": { "match_score": number, "matching_skills": [string], "missing_keywords": [string], "role_fit_summary": string },
"strengths": [string],
"weaknesses": [string],
"general_suggestions": [string]
},
"structured_resume": {
"basics": { "name": string, "email": string, "phone": string, "location": string, "summary": string },
"experience": [{ "company": string, "role": string, "startDate": string, "endDate": string, "bullets": [string] }],
"projects": [{ "name": string, "description": string, "technologies": [string] }],
"education": [{ "institution": string, "degree": string, "startDate": string, "endDate": string }],
"skills": [string]
},
"ai_improvements": {
"summary_rewrite": string,
"experience_bullet_improvements": [{ "original": string, "improved": string }],
"project_improvements": [{ "original": string, "improved": string }],
"suggested_skills": [string],
"keyword_suggestions": [{ "keyword": string, "importance": "high"|"medium"|"low", "suggested_usage": string }]
}
}

REMEMBER: Return ONLY JSON. No extra text outside JSON.
  `;

  try {
    const raw = await withRetryAndFallback((model) => callGemini(model, prompt));

    const result = GeminiResponseSchema.safeParse(raw);
    if (!result.success) {
      console.error("Gemini response failed Zod validation:", result.error.flatten());
      throw new Error(`AI response validation failed: ${result.error.errors.map((e) => e.message).join(", ")}`);
    }

    return result.data;
  } catch (error) {
    console.error("Gemini analyzeResume Error:", error);
    throw new Error(
      error.message.startsWith("AI response")
        ? error.message
        : "The AI service is currently at capacity. Please try again in a moment."
    );
  }
};

// ─── critiqueAnalysis ─────────────────────────────────────────────────────────

export const critiqueAnalysis = async (resumeText, jobDescription = "", firstAnalysis) => {
  const prompt = `
You are a skeptical senior recruiter with 20 years of experience reviewing AI-generated resume analyses.

Your task: Review the ATS analysis below and provide a critical second opinion.
Point out any overstatements, missing context, or areas where the analysis may be too generous.
Be constructive but honest.

Resume Text:
"""
${resumeText}
"""

Job Description:
"""
${jobDescription || "No job description provided — general analysis context."}
"""

AI Analysis to Critique:
"""
${JSON.stringify(firstAnalysis, null, 2)}
"""

OUTPUT FORMAT (STRICT JSON — no markdown, no extra text):
{
  "confidence_score": number (0-100, your confidence that the original analysis is accurate),
  "section_critiques": {
    "strengths": string (critique of the strengths listed — are they overstated?),
    "weaknesses": string (critique of the weaknesses — are any major ones missing?),
    "suggestions": string (critique of the suggestions — are they realistic and specific?)
  },
  "overall_notes": string (2-3 sentence overall assessment of the analysis quality)
}

REMEMBER: Return ONLY JSON. No extra text outside JSON.
  `;

  try {
    const raw = await withRetryAndFallback((model) => callGemini(model, prompt));

    const result = CritiqueSchema.safeParse(raw);
    if (!result.success) {
      console.error("Critique response failed Zod validation:", result.error.flatten());
      // Return a safe fallback rather than crashing the whole analysis
      return {
        confidence_score: 70,
        section_critiques: {
          strengths: "Critique unavailable.",
          weaknesses: "Critique unavailable.",
          suggestions: "Critique unavailable.",
        },
        overall_notes: "The AI critic was unable to generate a structured critique at this time.",
      };
    }

    return result.data;
  } catch (error) {
    console.error("Gemini critiqueAnalysis Error:", error);
    // Non-fatal: return a fallback so the main analysis still succeeds
    return {
      confidence_score: 70,
      section_critiques: {
        strengths: "Critique unavailable.",
        weaknesses: "Critique unavailable.",
        suggestions: "Critique unavailable.",
      },
      overall_notes: "The AI critic service was unavailable. The primary analysis is still valid.",
    };
  }
};
