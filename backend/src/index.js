import dotenv from 'dotenv';

dotenv.config();

// Validate Environment Variables
const requiredEnvVars = ['GEMINI_API_KEY', 'JWT_SECRET', 'DATABASE_URL'];
const missingEnvVars = requiredEnvVars.filter((envVar) => !process.env[envVar]);

if (missingEnvVars.length > 0) {
  console.error(`ERROR: Missing required environment variables: ${missingEnvVars.join(', ')}`);
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.error('ERROR: JWT_SECRET must be at least 32 characters long.');
  process.exit(1);
}

// Import after env validation so modules see the loaded variables.
const { createApp } = await import('./app.js');

const PORT = process.env.PORT || 5000;
createApp().listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
