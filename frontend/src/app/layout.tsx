import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Header } from "@/components/Header";
import { ServerStatusBanner } from "@/components/ServerStatusBanner";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Hiresense | AI Career Accelerator",
  description: "Next-generation AI-powered resume screening and career optimization platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>
          <ServerStatusBanner />
          <Header />
          {children}
        </Providers>
      </body>
    </html>
  );
}