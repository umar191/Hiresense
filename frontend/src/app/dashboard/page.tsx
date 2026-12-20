'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Plus, FileText, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Resume } from '@/types';

// JD match score when the user supplied a job description, otherwise the general ATS score.
const latestScore = (resume: Resume): number | null => {
  const latest = resume.analyses?.[0];
  return latest?.matchScore ?? latest?.atsScore ?? null;
};

export default function DashboardPage() {
  const { data: resumes, isLoading } = useQuery({
    queryKey: ['resumes'],
    queryFn: async () => {
      const response = await api.get<Resume[]>('/resume/history');
      return response.data;
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Manage and analyze your resumes</p>
          </div>
          <Link href="/upload">
            <Button className="rounded-full px-6 shadow-lg shadow-primary/20">
              <Plus className="w-4 h-4 mr-2" />
              Upload New Resume
            </Button>
          </Link>
        </header>

        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 rounded-3xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : resumes?.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed rounded-3xl space-y-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary">
              <Plus className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-bold">No resumes yet</h3>
              <p className="text-muted-foreground">Upload your first resume to get started</p>
            </div>
            <Link href="/upload">
              <Button variant="outline" className="rounded-full">Get Started</Button>
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {resumes?.map((resume, index) => (
              <motion.div
                key={resume.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="group bg-card border rounded-3xl p-6 hover:shadow-xl hover:shadow-primary/5 transition-all cursor-pointer relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Link href={`/results/${resume.id}`}>
                    <Button size="sm" variant="secondary" className="rounded-full h-8 px-3 text-xs">
                      View Results
                    </Button>
                  </Link>
                </div>
                
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold truncate pr-12">{resume.originalName}</h3>
                    <div className="flex items-center text-xs text-muted-foreground mt-1">
                      <Clock className="w-3 h-3 mr-1" />
                      {new Date(resume.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  
                  {latestScore(resume) !== null && (
                    <div className="pt-4 border-t flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Latest Score</span>
                        <span className="text-xl font-black text-primary">{latestScore(resume)}%</span>
                      </div>
                      <div className="h-2 w-24 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: `${latestScore(resume)}%` }} />
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}