'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import api, { getErrorMessage } from '@/lib/api';
import type { AuthResponse } from '@/types';

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(8, 'Confirm password must be at least 8 characters'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormValues) => {
    setIsLoading(true);
    setError(null);
    try {
      const { data: result } = await api.post<AuthResponse>('/auth/register', {
        email: data.email,
        password: data.password,
      });

      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));
      setIsSuccess(true);
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center floral-gradient px-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-background p-8 rounded-3xl shadow-xl space-y-6"
      >
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-primary">Join Hiresense</h1>
          <p className="text-muted-foreground italic text-sm">Start your journey to a better career</p>
        </div>

        {error && (
          <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-lg text-center font-medium border border-destructive/20 animate-shake">
            {error}
          </div>
        )}

        {isSuccess && (
          <div className="p-3 text-sm text-green-600 bg-green-50 rounded-lg text-center font-medium border border-green-200 animate-pulse">
            Welcome to Hiresense! Account created successfully.
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-medium ml-1">Email</label>
            <Input 
              {...register('email')}
              placeholder="name@example.com"
              type="email"
              className="rounded-xl h-11 border-primary/20 focus-visible:ring-primary"
            />
            {errors.email && <p className="text-xs text-destructive ml-1">{errors.email.message}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium ml-1">Password</label>
            <Input 
              {...register('password')}
              placeholder="••••••••"
              type="password"
              className="rounded-xl h-11 border-primary/20 focus-visible:ring-primary"
            />
            {errors.password && <p className="text-xs text-destructive ml-1">{errors.password.message}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium ml-1">Confirm Password</label>
            <Input 
              {...register('confirmPassword')}
              placeholder="••••••••"
              type="password"
              className="rounded-xl h-11 border-primary/20 focus-visible:ring-primary"
            />
            {errors.confirmPassword && <p className="text-xs text-destructive ml-1">{errors.confirmPassword.message}</p>}
          </div>

          <Button 
            disabled={isLoading}
            className="w-full rounded-xl h-11 text-lg font-bold mt-2" 
            type="submit"
          >
            {isLoading ? 'Creating account...' : 'Register'}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link href="/login" className="text-primary font-bold hover:underline">
            Login now
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
