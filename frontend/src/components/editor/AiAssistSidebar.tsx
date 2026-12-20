'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Plus,
  Zap,
  Lightbulb,
  Copy,
  Target,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { AiImprovements } from '@/types';

interface AiAssistSidebarProps {
  improvements: AiImprovements;
  onApplySummary: (newSummary: string) => void;
  onApplyBullet: (bulletValue: string) => void;
}

export function AiAssistSidebar({ improvements, onApplySummary, onApplyBullet }: AiAssistSidebarProps) {
  const [applyingSummary, setApplyingSummary] = useState(false);
  const [applyingBulletIdx, setApplyingBulletIdx] = useState<number | null>(null);

  const handleApplySummary = async () => {
    if (!improvements.summary_rewrite) return;
    setApplyingSummary(true);
    // Small delay so the spinner is visible — the actual apply is synchronous
    await new Promise((r) => setTimeout(r, 600));
    onApplySummary(improvements.summary_rewrite);
    setApplyingSummary(false);
  };

  const handleApplyBullet = async (improved: string, idx: number) => {
    setApplyingBulletIdx(idx);
    await new Promise((r) => setTimeout(r, 600));
    onApplyBullet(improved);
    setApplyingBulletIdx(null);
  };

  return (
    <div className="w-96 border-l bg-slate-50/50 h-screen overflow-y-auto p-6 space-y-8 sticky top-0">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">AI Assist</h2>
          <p className="text-xs text-slate-500">Real-time resume optimization</p>
        </div>
      </div>

      {/* Summary Rewrite */}
      {improvements.summary_rewrite && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              Summary Rewrite
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
              Pro Tip
            </span>
          </div>
          <Card className="border-amber-100 bg-amber-50/30 overflow-hidden group">
            <CardContent className="p-4 space-y-3">
              <p className="text-sm text-slate-700 leading-relaxed italic">
                &quot;{improvements.summary_rewrite}&quot;
              </p>
              <Button
                onClick={handleApplySummary}
                disabled={applyingSummary}
                className="w-full bg-white text-slate-900 border border-amber-200 hover:bg-amber-100 h-9 rounded-xl text-xs font-semibold shadow-sm disabled:opacity-70"
              >
                {applyingSummary ? (
                  <>
                    <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                    Applying...
                  </>
                ) : (
                  'Apply to Resume'
                )}
              </Button>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Improved Bullets */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-blue-500" />
          Impact Enhancements
        </h3>
        <div className="space-y-3">
          {improvements.experience_bullet_improvements?.slice(0, 4).map((item, idx) => (
            <motion.div
              key={idx}
              onClick={() => applyingBulletIdx === null && handleApplyBullet(item.improved, idx)}
              className={`p-4 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-shadow group ${
                applyingBulletIdx === idx ? 'opacity-70 cursor-wait' : 'cursor-pointer'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">AI Improvement</span>
                {applyingBulletIdx === idx ? (
                  <Loader2 className="w-3 h-3 text-blue-500 animate-spin" />
                ) : (
                  <Copy className="w-3 h-3 text-slate-300 group-hover:text-blue-500" />
                )}
              </div>
              <p className="text-xs text-slate-400 line-through mb-2">{item.original}</p>
              <p className="text-xs text-slate-800 font-medium leading-relaxed">{item.improved}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Keyword Matrix */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Target className="w-4 h-4 text-emerald-500" />
          Keyword Matrix
        </h3>
        <div className="flex flex-wrap gap-2">
          {improvements.keyword_suggestions?.map((k, idx) => (
            <div
              key={idx}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-medium transition-colors ${
                k.importance === 'high'
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              {k.keyword}
            </div>
          ))}
        </div>
      </section>

      {/* Suggested Skills */}
      <section className="space-y-4 pt-4 border-t border-slate-200">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-slate-400" />
          Skill Gaps
        </h3>
        <div className="space-y-2">
          {improvements.suggested_skills?.map((skill, idx) => (
            <div key={idx} className="flex items-center justify-between p-2 rounded-xl hover:bg-white transition-colors">
              <span className="text-xs text-slate-600">{skill}</span>
              <Button size="icon" variant="ghost" className="h-6 w-6 rounded-lg text-slate-400 hover:text-blue-600">
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
