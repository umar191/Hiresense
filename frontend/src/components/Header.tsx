import Link from 'next/link';
import { Layout } from 'lucide-react';
import { HeaderAuth } from './HeaderAuth';

export function Header() {
  return (
    <header className="px-6 py-4 flex items-center justify-between border-b bg-background/50 backdrop-blur-md sticky top-0 z-50 transition-all duration-300">
      <Link 
        href="/" 
        className="font-black text-2xl flex items-center gap-2 text-primary hover:opacity-80 transition-opacity"
      >
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Layout className="w-6 h-6" />
        </div>
        <span className="tracking-tighter">Hiresense</span>
      </Link>

      <HeaderAuth />
    </header>
  );
}
