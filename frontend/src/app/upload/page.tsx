'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api, { getErrorMessage } from '@/lib/api';
import type { Resume } from '@/types';
import { motion } from 'framer-motion';
import { Upload, FileText, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const MAX_FILE_SIZE_MB = 10;
  const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setError(`File is too large. Maximum allowed size is ${MAX_FILE_SIZE_MB} MB.`);
      setFile(null);
      e.target.value = '';
      return;
    }
    setError(null);
    setFile(selected);
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a resume file first.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError(`File is too large. Maximum allowed size is ${MAX_FILE_SIZE_MB} MB.`);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('resume', file);

      // 1. Upload resume
      const uploadRes = await api.post<Resume>('/resume/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const resumeId = uploadRes.data.id;

      // 2. Choose analysis type
      if (jobDescription.trim()) {
        // JD Matching
        await api.post(`/resume/match/${resumeId}`, { jobDescription });
      } else {
        // General ATS Analysis
        await api.post(`/resume/analyze/${resumeId}`);
      }

      router.push(`/results/${resumeId}`);
    } catch (err) {
      setError(getErrorMessage(err, 'Analysis failed. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen floral-gradient flex flex-col items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl w-full space-y-8"
      >
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-primary">Analyze Resume</h1>
          <p className="text-muted-foreground flex items-center justify-center gap-2">
            <Sparkles className="w-5 h-5 text-secondary" />
            Empower your application with AI-driven insights
          </p>
        </div>

        {error && (
          <div className="p-4 bg-destructive/10 text-destructive rounded-2xl text-center font-medium border border-destructive/20">
            {error}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-8">
          {/* File Upload Area */}
          <div className="space-y-4">
            <label className="text-lg font-bold flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Upload Resume
            </label>
            <div className={`relative border-2 border-dashed rounded-3xl p-8 transition-all flex flex-col items-center justify-center text-center space-y-4 ${file ? 'border-primary bg-primary/5' : 'border-primary/20 hover:border-primary/40 bg-background/50'}`}>
              <input 
                type="file" 
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={handleFileChange}
                accept=".pdf,.docx,.doc"
              />
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                <Upload className="w-8 h-8" />
              </div>
              <div>
                <p className="font-bold">{file ? file.name : 'Choose PDF or DOCX'}</p>
                <p className="text-sm text-muted-foreground">Drag and drop or click to browse</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Max file size: 10 MB</p>
              </div>
            </div>
          </div>

          {/* JD Area */}
          <div className="space-y-4">
            <label className="text-lg font-bold flex items-center gap-2">
              <ArrowRight className="w-5 h-5 text-primary" />
              Job Description <span className="text-sm font-normal text-muted-foreground ml-auto italic opacity-70">(Optional)</span>
            </label>
            <textarea 
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description here for keyword matching and semantic analysis..."
              className="w-full h-[220px] rounded-3xl border border-primary/20 bg-background/50 p-6 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-all resize-none"
            />
          </div>
        </div>

        <div className="pt-4 flex justify-center">
          <Button 
            onClick={handleUpload}
            disabled={isLoading}
            className="rounded-full h-14 px-12 text-xl font-bold shadow-xl shadow-primary/20"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-6 h-6 mr-3 animate-spin" />
                Analyzing...
              </>
            ) : (
              'Start AI Analysis'
            )}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}