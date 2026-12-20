'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { motion, AnimatePresence, LazyMotion, domMax } from 'framer-motion';
import {
  Save,
  ChevronLeft,
  Plus, 
  Trash2, 
  Briefcase,
  GraduationCap,
  Code2,
  User,
  Layout,
  FileText,
  Zap
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import dynamic from 'next/dynamic';
import { getErrorMessage } from '@/lib/api';
import {
  type ResumeFormValues,
  emptyResumeForm,
  fromFormValues,
  parseStructuredData,
  toFormValues,
} from '@/lib/resumeForm';
import type { Analysis, Resume } from '@/types';

const AiAssistSidebar = dynamic(() => import('@/components/editor/AiAssistSidebar').then(m => m.AiAssistSidebar), {
  ssr: false,
  loading: () => <div className="w-80 border-l bg-slate-50/50 animate-pulse" />
});

export default function EditorPage() {
  const { id } = useParams();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('basics');

  const { data: analysis, isLoading: isAnalysisLoading } = useQuery({
    queryKey: ['analysis', id],
    queryFn: () => api.get<Analysis>(`/resume/analysis/${id}`).then(res => res.data),
  });

  const { data: resume, isLoading: isResumeLoading } = useQuery({
    queryKey: ['resume', id],
    queryFn: () => api.get<Resume>(`/resume/${id}`).then(res => res.data),
  });

  const { register, control, handleSubmit, setValue, getValues, reset } = useForm<ResumeFormValues>({
    defaultValues: emptyResumeForm(),
  });

  const { fields: expFields, append: appendExp, remove: removeExp } = useFieldArray({
    control,
    name: "experience"
  });

  const { fields: projFields, append: appendProj, remove: removeProj } = useFieldArray({
    control,
    name: "projects"
  });

  useEffect(() => {
    // Priority: data saved from the editor > structure extracted by the analysis
    const saved = parseStructuredData(resume?.structuredData);
    const extracted = analysis?.details?.structured_resume;

    if (saved || extracted) {
      reset(toFormValues(saved ?? extracted));
    }
  }, [resume, analysis, reset]);

  const onSubmit = async (form: ResumeFormValues) => {
    try {
      await api.put(`/resume/update/${id}`, { structuredData: fromFormValues(form) });
      alert("Professional Resume Saved Successfully!");
    } catch (error) {
      alert(getErrorMessage(error, "Failed to save changes."));
    }
  };

  const handleApplySummary = (newSummary: string) => {
    setValue('basics.summary', newSummary);
  };

  const handleApplyBullet = (expIndex: number, bulletValue: string) => {
    const currentBullets = getValues(`experience.${expIndex}.bullets`) || "";
    setValue(`experience.${expIndex}.bullets`, `${currentBullets}\n${bulletValue}`.trim());
    setActiveTab('experience');
  };

  const handleDownloadPDF = async () => {
    const data = fromFormValues(getValues());
    const { default: jsPDF } = await import('jspdf');
    const doc = new jsPDF();
    let y = 20;

    doc.setFontSize(24);
    doc.setFont("helvetica", "bold");
    doc.text(data.basics?.name || "Your Name", 105, y, { align: "center" });
    y += 8;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    const contactInfo = [data.basics?.email, data.basics?.phone, data.basics?.location].filter(Boolean).join(" | ");
    doc.text(contactInfo, 105, y, { align: "center" });
    y += 12;

    if (data.basics?.summary) {
      doc.setFontSize(10);
      const splitSummary = doc.splitTextToSize(data.basics.summary, 190);
      doc.text(splitSummary, 10, y);
      y += (splitSummary.length * 5) + 5;
    }

    if (data.experience && data.experience.length > 0) {
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Professional Experience", 10, y);
      y += 2;
      doc.line(10, y, 200, y);
      y += 6;

      data.experience.forEach((exp) => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(exp.role || "Role", 10, y);
        
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        const dates = [exp.startDate, exp.endDate].filter(Boolean).join(" - ");
        doc.text(dates, 200, y, { align: "right" });
        y += 5;
        
        doc.text(exp.company || "Company", 10, y);
        y += 5;

        (exp.bullets ?? []).forEach((bullet) => {
          if (y > 280) { doc.addPage(); y = 20; }
          const bulletLines = doc.splitTextToSize(`\u2022 ${bullet}`, 180);
          doc.text(bulletLines, 15, y);
          y += (bulletLines.length * 5);
        });
        y += 5;
      });
    }

    // Projects
    if (data.projects && data.projects.length > 0) {
      if (y > 250) { doc.addPage(); y = 20; }
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Projects", 10, y);
      y += 2;
      doc.line(10, y, 200, y);
      y += 6;

      data.projects.forEach((proj) => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(proj.name || "Project Name", 10, y);
        y += 5;
        
        if (proj.description) {
          doc.setFontSize(10);
          doc.setFont("helvetica", "normal");
          const splitDesc = doc.splitTextToSize(proj.description, 190);
          doc.text(splitDesc, 10, y);
          y += (splitDesc.length * 5);
        }
        y += 2;
      });
    }

    // Education
    if (data.education && data.education.length > 0) {
      if (y > 250) { doc.addPage(); y = 20; }
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Education", 10, y);
      y += 2;
      doc.line(10, y, 200, y);
      y += 6;

      data.education.forEach((edu) => {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.text(edu.degree || "Degree", 10, y);
        
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        const dates = [edu.startDate, edu.endDate].filter(Boolean).join(" - ");
        doc.text(dates, 200, y, { align: "right" });
        y += 5;
        doc.text(edu.institution || "Institution", 10, y);
        y += 7;
      });
    }

    // Skills
    if (data.skills?.length) {
       if (y > 270) { doc.addPage(); y = 20; }
       doc.setFontSize(14);
       doc.setFont("helvetica", "bold");
       doc.text("Skills", 10, y);
       y += 2;
       doc.line(10, y, 200, y);
       y += 6;
       doc.setFontSize(10);
       doc.setFont("helvetica", "normal");
       const skillsList = data.skills.join(", ");
       const splitSkills = doc.splitTextToSize(skillsList, 190);
       doc.text(splitSkills, 10, y);
    }

    doc.save(`${(data.basics?.name || 'Resume').replace(/\s+/g, '_')}_Optimized.pdf`);
  };

  if (isAnalysisLoading || isResumeLoading) return (
    <div className="flex items-center justify-center min-vh-100 bg-slate-950">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full" />
    </div>
  );

  const aiImprovements = analysis?.details?.ai_improvements ?? {};

  return (
    <LazyMotion features={domMax}>
      <div className="min-h-screen bg-white flex">
        {/* Left Navigation Sidebar */}
        <aside className="w-64 border-r bg-slate-50/50 p-6 flex flex-col sticky top-0 h-screen">
          <div className="flex items-center gap-2 mb-10 px-2 cursor-pointer" onClick={() => router.push('/dashboard')}>
            <div className="w-8 h-8 bg-slate-900 rounded-xl flex items-center justify-center">
              <Layout className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-slate-900">HireSense</span>
          </div>

          <nav className="space-y-1 flex-1">
            {[
              { id: 'basics', label: 'Basics', icon: User },
              { id: 'experience', label: 'Work Experience', icon: Briefcase },
              { id: 'projects', label: 'Projects', icon: Code2 },
              { id: 'education', label: 'Education', icon: GraduationCap },
              { id: 'skills', label: 'Skills', icon: Zap },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  activeTab === item.id 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' 
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="pt-6 border-t">
            <Button 
              onClick={handleSubmit(onSubmit)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-lg border-b-4 border-slate-950 active:border-b-0 active:translate-y-1 transition-all"
            >
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </Button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto bg-white">
          <div className="max-w-4xl mx-auto py-12 px-8">
            <header className="mb-12 flex justify-between items-end">
              <div>
                <p className="text-blue-600 font-semibold mb-2">Resume Editor</p>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                  {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
                </h1>
              </div>
              <div className="flex gap-3">
                <Button onClick={handleDownloadPDF} variant="outline" className="rounded-xl border-blue-200 text-blue-600 hover:bg-blue-50 bg-white shadow-sm">
                  <FileText className="w-4 h-4 mr-2" />
                  Download PDF
                </Button>
                <Button variant="ghost" onClick={() => router.push(`/results/${analysis?.resumeId || id}`)} className="text-slate-400 hover:text-slate-900 rounded-xl">
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Back to Analysis
                </Button>
              </div>
            </header>

            <form className="space-y-12 pb-24">
              <AnimatePresence mode="wait">
                {activeTab === 'basics' && (
                  <motion.div 
                    key="basics"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-8"
                  >
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                          <Label>Full Name</Label>
                          <Input {...register('basics.name')} placeholder="John Doe" className="rounded-xl border-slate-200 focus:ring-blue-500" />
                      </div>
                      <div className="space-y-2">
                          <Label>Email</Label>
                          <Input {...register('basics.email')} placeholder="john@example.com" className="rounded-xl border-slate-200" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                          <Label>Phone</Label>
                          <Input {...register('basics.phone')} placeholder="+1 234 567 890" className="rounded-xl border-slate-200" />
                      </div>
                      <div className="space-y-2">
                          <Label>Location</Label>
                          <Input {...register('basics.location')} placeholder="New York, NY" className="rounded-xl border-slate-200" />
                      </div>
                    </div>
                    <div className="space-y-2">
                          <Label>Professional Summary</Label>
                          <Textarea 
                            {...register('basics.summary')} 
                            placeholder="Tell your professional story..."
                            className="rounded-xl border-slate-200 min-h-[150px] leading-relaxed" 
                          />
                      </div>
                  </motion.div>
                )}

                {activeTab === 'experience' && (
                  <motion.div 
                    key="experience"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-8"
                  >
                    {expFields.map((field, index) => (
                      <Card key={field.id} className="rounded-2xl border-slate-100 shadow-sm relative group overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <CardHeader className="flex flex-row items-center justify-between pb-2 bg-slate-50/50">
                          <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                                  <span className="text-xs font-bold text-blue-600">{index + 1}</span>
                              </div>
                              <CardTitle className="text-base font-bold">Role {index + 1}</CardTitle>
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => removeExp(index)} className="text-slate-400 hover:text-red-500 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </CardHeader>
                        <CardContent className="p-6 grid grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <Label>Company</Label>
                            <Input {...register(`experience.${index}.company`)} className="rounded-xl border-slate-200" />
                          </div>
                          <div className="space-y-2">
                            <Label>Job Role</Label>
                            <Input {...register(`experience.${index}.role`)} className="rounded-xl border-slate-200" />
                          </div>
                          <div className="space-y-2">
                            <Label>Start Date</Label>
                            <Input {...register(`experience.${index}.startDate`)} className="rounded-xl border-slate-200" />
                          </div>
                          <div className="space-y-2">
                            <Label>End Date</Label>
                            <Input {...register(`experience.${index}.endDate`)} className="rounded-xl border-slate-200" />
                          </div>
                          <div className="col-span-2 space-y-2">
                            <Label>Achievements (Bullet Points)</Label>
                            <Textarea 
                              {...register(`experience.${index}.bullets`)}
                              placeholder="One achievement per line"
                              className="rounded-xl border-slate-200 min-h-[120px]" 
                            />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    <Button 
                      type="button"
                      onClick={() => appendExp({ company: '', role: '', startDate: '', endDate: '', bullets: '' })}
                      className="w-full py-8 border-2 border-dashed border-slate-100 text-slate-400 hover:bg-slate-50 hover:border-slate-200 hover:text-blue-500 rounded-2xl transition-all font-medium"
                    >
                      <Plus className="w-5 h-5 mr-2" />
                      Add Experience
                    </Button>
                  </motion.div>
                )}

                {activeTab === 'projects' && (
                  <motion.div 
                    key="projects"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-8"
                  >
                    {projFields.map((field, index) => (
                      <Card key={field.id} className="rounded-2xl border-slate-100 shadow-sm relative group overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <CardHeader className="flex flex-row items-center justify-between pb-2 bg-slate-50/50">
                          <CardTitle className="text-base font-bold">Project {index + 1}</CardTitle>
                          <Button variant="ghost" size="icon" onClick={() => removeProj(index)} className="text-slate-400 hover:text-red-500 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </CardHeader>
                        <CardContent className="p-6 space-y-6">
                          <div className="space-y-2">
                            <Label>Project Name</Label>
                            <Input {...register(`projects.${index}.name`)} className="rounded-xl border-slate-200" />
                          </div>
                          <div className="space-y-2">
                            <Label>Description</Label>
                            <Textarea {...register(`projects.${index}.description`)} className="rounded-xl border-slate-200" />
                          </div>
                          <div className="space-y-2">
                            <Label>Technologies (Comma separated)</Label>
                            <Input {...register(`projects.${index}.technologies`)} className="rounded-xl border-slate-200" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    <Button 
                      type="button"
                      onClick={() => appendProj({ name: '', description: '', technologies: '' })}
                      className="w-full py-8 border-2 border-dashed border-slate-100 text-slate-400 hover:bg-slate-50 hover:border-slate-200 hover:text-emerald-500 rounded-2xl transition-all font-medium"
                    >
                      <Plus className="w-5 h-5 mr-2" />
                      Add Project
                    </Button>
                  </motion.div>
                )}

                {activeTab === 'education' && (
                  <motion.div 
                    key="education"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-8"
                  >
                    <Card className="rounded-2xl border-slate-100 shadow-sm p-6 grid grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label>Institution</Label>
                        <Input {...register('education.0.institution')} className="rounded-xl border-slate-200" />
                      </div>
                      <div className="space-y-2">
                        <Label>Degree / Diploma</Label>
                        <Input {...register('education.0.degree')} className="rounded-xl border-slate-200" />
                      </div>
                      <div className="space-y-2">
                        <Label>Start Date</Label>
                        <Input {...register('education.0.startDate')} className="rounded-xl border-slate-200" />
                      </div>
                      <div className="space-y-2">
                        <Label>End Date</Label>
                        <Input {...register('education.0.endDate')} className="rounded-xl border-slate-200" />
                      </div>
                    </Card>
                  </motion.div>
                )}

                {activeTab === 'skills' && (
                  <motion.div 
                    key="skills"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="space-y-8"
                  >
                    <div className="space-y-2">
                      <Label>Core Skills (Separate with Commas)</Label>
                      <Textarea 
                        {...register('skills')}
                        placeholder="React, TypeScript, AWS, Project Management..."
                        className="rounded-xl border-slate-200 min-h-[200px] text-lg p-6" 
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>
        </main>

        {/* Right AI Assist Sidebar */}
        <AiAssistSidebar 
          improvements={aiImprovements} 
          onApplySummary={handleApplySummary}
          onApplyBullet={(bullet) => handleApplyBullet(0, bullet)} // Default to first experience role
        />
      </div>
    </LazyMotion>
  );
}
