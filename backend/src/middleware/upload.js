import multer from 'multer';

const ALLOWED_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
]);

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

// Resumes are parsed in memory and never written to disk, so personal data
// in the original file is not kept on the server after the text is extracted.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error('Invalid file type. Only PDF and DOCX are allowed.');
      err.status = 400;
      cb(err);
    }
  },
});
