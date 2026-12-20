'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { motion, LazyMotion, domMax } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  Layout,
  MessageSquare,
  History,
  Target,
  Trophy,
  AlertTriangle,
  ArrowRight,
  Copy,
  Download,
  ShieldAlert,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useState } from 'react';
import type { Analysis, AtsAnalysis, AiImprovements } from '@/types';

export default function ResultsPage() {
  const { id } = useParams();
  const router = useRouter();
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const { data: analysis, isLoading, error } = useQuery({
    queryKey: ['analysis', id],
    queryFn: () => api.get<Analysis>(`/resume/analysis/${id}`).then((res) => res.data),
  });

  const generatePDF = async () => {
    if (!analysis?.details) return;
    const { default: jsPDF } = await import('jspdf');
    const details = analysis.details.analysis;
    const bullets = analysis.details.ai_improvements?.experience_bullet_improvements ?? [];
    const doc = new jsPDF();

    doc.setFillColor(30, 41, 59);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text('HireSense AI Optimized Resume', 15, 25);
    doc.setFontSize(12);
    doc.text(`ATS Score: ${details.overall_score}%`, 15, 33);

    let y = 50;

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(16);
    doc.text('Key Strengths', 15, y);
    y += 10;
    doc.setFontSize(10);
    details.strengths?.forEach((s) => {
      doc.text(`\u2022 ${s}`, 20, y);
      y += 7;
    });

    y += 10;
    doc.setFontSize(16);
    doc.text('AI-Improved Bullet Points', 15, y);
    y += 10;
    doc.setFontSize(9);
    bullets.slice(0, 5).forEach((b) => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.setFont('helvetica', 'bold');
      doc.text('Original:', 15, y);
      doc.setFont('helvetica', 'normal');
      const origLines = doc.splitTextToSize(b.original, 170);
      doc.text(origLines, 25, y);
      y += origLines.length * 5 + 2;
      doc.setFont('helvetica', 'bold');
      doc.text('Improved:', 15, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(22, 163, 74);
      const impLines = doc.splitTextToSize(b.improved, 170);
      doc.text(impLines, 25, y);
      doc.setTextColor(30, 41, 59);
      y += impLines.length * 5 + 10;
    });

    if (y > 240) { doc.addPage(); y = 20; }
    doc.setFontSize(16);
    doc.text('Expert Recommendations', 15, y);
    y += 10;
    doc.setFontSize(10);
    details.general_suggestions?.forEach((s) => {
      if (y > 280) { doc.addPage(); y = 20; }
      const lines = doc.splitTextToSize(`\u2022 ${s}`, 180);
      doc.text(lines, 15, y);
      y += lines.length * 6;
    });

    doc.save(`optimized_resume_report_${id}.pdf`);
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  if (isLoading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-4">
          <Sparkles className="w-16 h-16 text-primary animate-pulse mx-auto" />
          <h2 className="text-2xl font-bold text-slate-900">Expert Analysis in Progress...</h2>
          <p className="text-slate-500">Evaluating your career potential with advanced AI</p>
        </div>
      </div>
    );

  if (error || !analysis)
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
        <Card className="max-w-md w-full text-center p-8 border-destructive/20 shadow-2xl bg-white">
          <XCircle className="w-20 h-20 text-destructive mx-auto mb-6" />
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Analysis Failed</h2>
          <p className="text-slate-500 mb-8">We couldn&apos;t retrieve your data. Please try again.</p>
          <Button onClick={() => router.push('/dashboard')} size="lg" className="w-full rounded-2xl">
            Return to Dashboard
          </Button>
        </Card>
      </div>
    );

  // If details are missing (e.g. an old record), show only the stored score —
  // never invent strengths or sub-scores.
  const details: AtsAnalysis = analysis.details?.analysis ?? { overall_score: analysis.atsScore ?? 0 };
  const aiImprovements: AiImprovements = analysis.details?.ai_improvements ?? {};
  const bulletImprovements = aiImprovements.experience_bullet_improvements ?? analysis.improvedBullets ?? [];
  const keywordSuggestions = aiImprovements.keyword_suggestions ?? [];
  const critique = analysis.critique;

  const score = details.overall_score || 0;
  const scoreColor = score > 80 ? 'text-green-600' : score > 60 ? 'text-amber-600' : 'text-red-600';

  const critiqueConfidence = critique?.confidence_score ?? null;
  const critiqueBarColor =
    critiqueConfidence === null
      ? 'bg-slate-400'
      : critiqueConfidence >= 75
      ? 'bg-green-500'
      : critiqueConfidence >= 50
      ? 'bg-amber-500'
      : 'bg-red-500';

  return (
    <LazyMotion features={domMax}>
      <div className="min-h-screen bg-[#F8FAFC]">
        {/* Navigation */}
        <nav className="h-20 border-b bg-white/80 backdrop-blur-xl sticky top-0 z-50 flex items-center px-8 justify-between shadow-sm">
          <div className="flex items-center gap-6">
            <Button variant="ghost" onClick={() => router.push('/dashboard')} className="rounded-2xl hover:bg-slate-100 group">
              <History className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" />
              History
            </Button>
            <div className="h-6 w-[1px] bg-slate-200" />
            <h1 className="text-lg font-bold bg-gradient-to-r from-slate-900 to-slate-600 bg-clip-text text-transparent">
              HireSense Expert Analysis
            </h1>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="rounded-2xl border-slate-200 hover:bg-slate-50" onClick={() => router.push('/upload')}>
              Scan New Resume
            </Button>
            <Button
              variant="outline"
              className="rounded-2xl border-blue-200 text-blue-600 hover:bg-blue-50"
              onClick={() => router.push(`/editor/${analysis.resumeId}`)}
            >
              <Layout className="w-4 h-4 mr-2" />
              Open Editor
            </Button>
            <Button className="rounded-2xl shadow-lg shadow-primary/25 bg-primary hover:bg-primary/90" onClick={generatePDF}>
              <Download className="w-4 h-4 mr-2" />
              Download Expert Report
            </Button>
          </div>
        </nav>

        <main className="max-w-7xl mx-auto px-8 py-12 space-y-12">
          {/* Score Hero */}
          <section className="grid lg:grid-cols-3 gap-8 items-start">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="lg:col-span-1 bg-white border border-slate-100 p-8 rounded-[2rem] shadow-xl shadow-slate-200/50 flex flex-col items-center text-center relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6 opacity-10">
                <Trophy className="w-24 h-24" />
              </div>
              <span className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2">ATS Compatibility Score</span>
              <div className={`text-9xl font-black mb-4 tracking-tighter ${scoreColor}`}>
                {score}
                <span className="text-3xl font-bold opacity-30">%</span>
              </div>
              <p className="text-lg font-semibold text-slate-900 mb-6 px-4">
                {score > 80
                  ? 'Your profile is in the top 5% of candidates.'
                  : score > 60
                  ? 'Strong profile with high potential for optimization.'
                  : 'Significant gaps detected in ATS formatting and keywords.'}
              </p>
              <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${score}%` }}
                  className={`h-full ${score > 80 ? 'bg-green-500' : score > 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="lg:col-span-2 bg-slate-900 text-white p-10 rounded-[2rem] shadow-2xl relative"
            >
              <div className="flex items-center gap-4 mb-6">
                <Target className="w-8 h-8 text-primary" />
                <h2 className="text-2xl font-bold">Role Fit Strategy</h2>
              </div>
              <p className="text-xl text-slate-300 leading-relaxed font-medium">
                {details.jd_match?.role_fit_summary || 'No role-fit summary was generated for this analysis.'}
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-10">
                {Object.entries(details.ats_score ?? {}).map(([key, val]) => (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
                      <span>{key.replace('_', ' ')}</span>
                      <span className="text-white">{val}%</span>
                    </div>
                    <Progress value={val} className="h-1.5 bg-slate-800" />
                  </div>
                ))}
              </div>
            </motion.div>
          </section>

          {/* ── Recruiter's Second Opinion ─────────────────────────────────── */}
          {critique && (
            <motion.section
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="bg-amber-50 border border-amber-200 rounded-[2rem] p-8 space-y-6 shadow-lg shadow-amber-100/60"
            >
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-100 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-6 h-6 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-amber-900">Recruiter&apos;s Second Opinion</h3>
                    <p className="text-xs text-amber-600 font-medium">Skeptical senior recruiter · 20 yrs experience</p>
                  </div>
                </div>
                <span className="text-[11px] font-black uppercase tracking-widest text-amber-700 bg-amber-100 border border-amber-200 px-3 py-1 rounded-full self-start sm:self-auto">
                  AI Critic Agent
                </span>
              </div>

              {/* Confidence Score */}
              {critiqueConfidence !== null && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-semibold text-amber-800">Analysis Confidence Score</span>
                    <span className="text-2xl font-black text-amber-900">{critiqueConfidence}%</span>
                  </div>
                  <div className="w-full bg-amber-100 h-3 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${critiqueConfidence}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      className={`h-full rounded-full ${critiqueBarColor}`}
                    />
                  </div>
                  <p className="text-xs text-amber-600">
                    {critiqueConfidence >= 75
                      ? 'The primary analysis is highly reliable.'
                      : critiqueConfidence >= 50
                      ? 'The analysis is reasonable but review the critiques below.'
                      : 'The analysis may be overly optimistic — read the critiques carefully.'}
                  </p>
                </div>
              )}

              {/* Section Critiques */}
              {critique.section_critiques && (
                <div className="grid md:grid-cols-3 gap-4">
                  {[
                    { key: 'strengths', label: 'Strengths Critique', icon: Trophy },
                    { key: 'weaknesses', label: 'Weaknesses Critique', icon: AlertTriangle },
                    { key: 'suggestions', label: 'Suggestions Critique', icon: MessageSquare },
                  ].map(({ key, label, icon: Icon }) => {
                    const text = critique.section_critiques?.[key as keyof typeof critique.section_critiques];
                    if (!text || text === 'Critique unavailable.') return null;
                    return (
                      <div key={key} className="bg-white border border-amber-100 rounded-2xl p-5 space-y-2 shadow-sm">
                        <div className="flex items-center gap-2 mb-1">
                          <Icon className="w-4 h-4 text-amber-500 shrink-0" />
                          <span className="text-xs font-bold uppercase tracking-wider text-amber-700">{label}</span>
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed">{text}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Overall Notes */}
              {critique.overall_notes && critique.overall_notes !== 'Critique unavailable.' && (
                <div className="bg-amber-100/60 border border-amber-200 rounded-2xl p-5">
                  <p className="text-sm font-semibold text-amber-800 mb-1">Overall Assessment</p>
                  <p className="text-sm text-amber-900 leading-relaxed">{critique.overall_notes}</p>
                </div>
              )}
            </motion.section>
          )}

          {/* Bullet Point Enhancer */}
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Sparkles className="w-8 h-8 text-amber-500" />
                <h3 className="text-2xl font-bold text-slate-900">AI Bullet Point Enhancer</h3>
              </div>
              <span className="text-sm font-medium text-slate-500 bg-slate-100 px-4 py-1.5 rounded-full">STAR Method Applied</span>
            </div>
            <div className="grid gap-4">
              {bulletImprovements.map((item, idx) => (
                <motion.div
                  key={idx}
                  className="bg-white border border-slate-200 rounded-3xl p-6 group transition-all hover:shadow-lg hover:border-slate-300"
                >
                  <div className="flex flex-col md:flex-row gap-6 items-center">
                    <div className="flex-1 space-y-2 opacity-50 group-hover:opacity-70 transition-opacity">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Original</span>
                      <p className="text-sm italic">{item.original}</p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-full">
                      <ArrowRight className="w-6 h-6 text-slate-300" />
                    </div>
                    <div className="flex-[1.5] space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-green-600">Improved by AI</span>
                        <Button variant="ghost" size="sm" className="h-8 rounded-xl" onClick={() => copyToClipboard(item.improved, idx)}>
                          {copiedIndex === idx ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                        </Button>
                      </div>
                      <p className="text-base font-medium leading-relaxed text-slate-900">{item.improved}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Strengths & Weaknesses */}
          <section className="grid md:grid-cols-2 gap-8">
            <Card className="rounded-[2rem] border-none shadow-xl bg-green-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-green-900">
                  <Trophy className="w-6 h-6 text-green-600" />
                  Key Strengths
                </CardTitle>
                <CardDescription className="text-green-700">What you did exceptionally well</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {details.strengths?.map((s: string, i: number) => (
                  <div key={i} className="flex gap-3 items-start">
                    <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
                    <p className="text-sm font-semibold text-green-800">{s}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="rounded-[2rem] border-none shadow-xl bg-red-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-red-900">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                  Critical Weaknesses
                </CardTitle>
                <CardDescription className="text-red-700">High impact areas for improvement</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {details.weaknesses?.map((w: string, i: number) => (
                  <div key={i} className="flex gap-3 items-start">
                    <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                    <p className="text-sm font-semibold text-red-800">{w}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>

          {/* Keyword Matrix */}
          <section className="bg-white border border-slate-100 p-10 rounded-[2.5rem] shadow-xl space-y-8">
            <div className="flex flex-col md:flex-row justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-2xl font-bold flex items-center gap-3">
                  <Target className="w-7 h-7 text-primary" />
                  Keyword Optimization Matrix
                </h3>
                <p className="text-slate-500">Industry-specific keywords identified for this role</p>
              </div>
              <div className="flex gap-2 h-max">
                <span className="px-4 py-1.5 bg-green-100 text-green-700 rounded-full text-xs font-bold uppercase tracking-widest leading-none flex items-center">
                  Matched
                </span>
                <span className="px-4 py-1.5 bg-slate-100 text-slate-500 rounded-full text-xs font-bold uppercase tracking-widest leading-none flex items-center">
                  Missing
                </span>
              </div>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {['high', 'medium', 'low'].map((importance) => (
                <div key={importance} className="space-y-4">
                  <h4 className="text-[10px] font-black uppercase tracking-[3px] text-slate-400 pl-1">{importance} Priority</h4>
                  <div className="space-y-3">
                    {keywordSuggestions
                      .filter((kw) => kw.importance === importance)
                      .map((kw, i) => (
                        <div key={i} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-slate-200 transition-colors">
                          <span className={`${details.jd_match?.matching_skills?.includes(kw.keyword) ? 'text-green-700' : 'text-slate-900'} font-bold block mb-1`}>
                            {kw.keyword}
                          </span>
                          <p className="text-[11px] text-slate-500 leading-tight">{kw.suggested_usage}</p>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Career Coach Recommendations */}
          <section className="space-y-6">
            <h3 className="text-2xl font-bold flex items-center gap-3">
              <MessageSquare className="w-8 h-8 text-primary" />
              Career Coach Recommendations
            </h3>
            <div className="grid gap-4">
              {details.general_suggestions?.map((s: string, idx: number) => (
                <div key={idx} className="p-6 bg-white border border-slate-100 rounded-3xl flex gap-5 items-start">
                  <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center shrink-0 text-primary font-bold">
                    {idx + 1}
                  </div>
                  <p className="text-slate-700 font-medium leading-relaxed">{s}</p>
                </div>
              ))}
            </div>
          </section>
        </main>

        <footer className="max-w-7xl mx-auto px-8 py-12 border-t mt-12 text-center text-slate-500 text-sm">
          Generated by HireSense AI &bull; Expert Recruiter Insight Engine v2.0
        </footer>
      </div>
    </LazyMotion>
  );
}
