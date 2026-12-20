'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { LogOut, LayoutDashboard } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const noopSubscribe = () => () => {};

export function HeaderAuth() {
  const router = useRouter();
  // Re-render on navigation so the login state is re-read after login/logout redirects.
  usePathname();
  // false during server render, true in the browser — avoids a hydration mismatch.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const isLoggedIn = mounted && !!localStorage.getItem('token');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  if (!mounted) return (
    <div className="flex items-center gap-3 h-9">
       {/* Skeleton placeholder to avoid layout shift */}
       <div className="w-20 h-9 bg-slate-100 animate-pulse rounded-full" />
    </div>
  );

  return (
    <nav className="flex items-center gap-4 md:gap-6">
      <AnimatePresence mode="wait">
        {isLoggedIn ? (
          <motion.div 
            key="logged-in"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="flex items-center gap-3"
          >
            <Link href="/dashboard" className="hidden md:block">
              <Button variant="ghost" size="sm" className="rounded-full font-medium">
                <LayoutDashboard className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
            </Link>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleLogout} 
              className="rounded-full font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/5"
            >
              <LogOut className="w-4 h-4 md:mr-2" />
              <span className="hidden md:inline">Logout</span>
            </Button>
          </motion.div>
        ) : (
          <motion.div 
            key="logged-out"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="flex items-center gap-3"
          >
            <Link href="/login">
              <Button variant="ghost" size="sm" className="rounded-full font-medium">
                Login
              </Button>
            </Link>
            <Link href="/register" className="hidden sm:block">
              <Button size="sm" className="rounded-full px-6 font-bold shadow-lg shadow-primary/20">
                Join Now
              </Button>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
