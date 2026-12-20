'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

export function HeroSection() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.2, delayChildren: 0.3 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  return (
    <section className="px-6 py-20 lg:py-32 flex flex-col items-center text-center">
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="max-w-4xl space-y-6"
      >
        <motion.div variants={itemVariants}>
          <h1 className="text-5xl lg:text-7xl font-extrabold tracking-tight">
            Accelerate Your Career with <span className="text-primary italic">Hiresense AI</span>
          </h1>
        </motion.div>
        <motion.p variants={itemVariants} className="text-xl text-muted-foreground max-w-2xl mx-auto">
          The ultimate AI-powered resume analyzer. Get real-time scoring, keyword gap analysis, and expert-level improvements in seconds.
        </motion.p>
        <motion.div variants={itemVariants} className="flex gap-4 justify-center">
          <Link href="/register">
            <Button size="lg" className="rounded-full px-8 h-12 text-lg">
              Analyze Now <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </Link>
          <Link href="#features">
            <Button variant="outline" size="lg" className="rounded-full px-8 h-12 text-lg">
              Learn More
            </Button>
          </Link>
        </motion.div>
      </motion.div>
    </section>
  );
}
