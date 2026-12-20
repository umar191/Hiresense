// frontend/src/components/__tests__/HeroSection.test.tsx
import React from 'react';
import { render, screen } from '@testing-library/react';
import { HeroSection } from '../landing/HeroSection';

// next/link renders a plain <a> in the test environment
jest.mock('next/link', () => {
  const MockLink = ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  );
  MockLink.displayName = 'MockLink';
  return MockLink;
});

// framer-motion: render children without animations
jest.mock('framer-motion', () => {
  const actual = jest.requireActual<typeof import('framer-motion')>('framer-motion');
  return {
    ...actual,
    motion: new Proxy(
      {},
      {
        get: (_target, prop: string) =>
          ({ children, ...rest }: React.HTMLAttributes<HTMLElement> & { children?: React.ReactNode }) =>
            React.createElement(prop, rest, children),
      }
    ),
  };
});

describe('HeroSection', () => {
  it('renders the main headline', () => {
    render(<HeroSection />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/Hiresense AI/i)).toBeInTheDocument();
  });

  it('renders the "Analyze Now" CTA button', () => {
    render(<HeroSection />);
    const analyzeBtn = screen.getByRole('link', { name: /Analyze Now/i });
    expect(analyzeBtn).toBeInTheDocument();
    expect(analyzeBtn).toHaveAttribute('href', '/register');
  });

  it('renders the "Learn More" button linking to #features', () => {
    render(<HeroSection />);
    const learnBtn = screen.getByRole('link', { name: /Learn More/i });
    expect(learnBtn).toBeInTheDocument();
    expect(learnBtn).toHaveAttribute('href', '#features');
  });

  it('renders the subtitle description text', () => {
    render(<HeroSection />);
    expect(screen.getByText(/AI-powered resume analyzer/i)).toBeInTheDocument();
  });
});
