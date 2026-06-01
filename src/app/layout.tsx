import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Header from '@/components/Header';
import { Suspense } from 'react';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'LeaveFlow - Leave Management System',
  description: 'An enterprise-grade Leave Management System built with Next.js and SQLite.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className={`${inter.className} flex flex-col min-h-screen bg-background text-foreground`}>
        <Suspense fallback={<div className="h-16 border-b bg-background" />}>
          <Header />
        </Suspense>
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="border-t py-4 text-center text-xs text-muted-foreground bg-muted/20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            &copy; {new Date().getFullYear()} LeaveFlow. All rights reserved. Built for enterprise efficiency.
          </div>
        </footer>
      </body>
    </html>
  );
}