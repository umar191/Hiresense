import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import {
  uploadResume,
  analyzeResumeContent,
  matchWithJD,
  getHistory,
  getAnalysis,
  updateResumeData,
  getResume,
} from '../controllers/resume.js';

const router = express.Router();

// Every resume route requires a logged-in user; controllers also check ownership.
router.use(authenticate);

router.post('/upload', aiLimiter, upload.single('resume'), uploadResume);
router.post('/analyze/:resumeId', aiLimiter, analyzeResumeContent);
router.post('/match/:resumeId', aiLimiter, matchWithJD);
router.get('/history', getHistory);
router.get('/analysis/:resumeId', getAnalysis);
router.get('/:resumeId', getResume);
router.put('/update/:resumeId', updateResumeData);

export default router;
