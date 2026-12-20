import Link from 'next/link';
import { Zap, Search, Smartphone } from 'lucide-react';
import { HeroSection } from '@/components/landing/HeroSection';

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen floral-gradient">
      <main className="flex-1">
        {/* Hero Section */}
        <HeroSection />

        {/* Features Section */}
        <section id="features" className="px-6 py-20 bg-background/80">
          <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-12 text-center">
            <div className="space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto text-primary">
                <Zap className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold">Smart ATS Scoring</h3>
              <p className="text-muted-foreground">Get a professional 0-100 score based on formatting, structure, and keyword density.</p>
            </div>
            <div className="space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-secondary/20 flex items-center justify-center mx-auto text-secondary-foreground">
                <Search className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold">JD Matching</h3>
              <p className="text-muted-foreground">Detailed semantic analysis between your resume and a specific job description.</p>
            </div>
            <div className="space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center mx-auto text-accent-foreground">
                <Smartphone className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold">AI Improvements</h3>
              <p className="text-muted-foreground">Automatically rewrite your bullet points for maximum impact using Gemini AI.</p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="px-6 py-8 border-t bg-background text-sm flex flex-col md:flex-row justify-between items-center gap-4">
        <p className="text-muted-foreground">© 2026 Hiresense Platform. All rights reserved.</p>
        <div className="flex gap-6">
          <Link href="#" className="hover:text-primary">Privacy</Link>
          <Link href="#" className="hover:text-primary">Terms</Link>
        </div>
      </footer>
    </div>
  );
}