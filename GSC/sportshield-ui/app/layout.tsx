import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SportShield AI — Digital Asset Protection Platform',
  description: 'AI-powered IP protection for sports organizations. Real-time threat detection, automated DMCA workflows, and asset fingerprinting powered by Google Cloud.',
  keywords: 'sports IP protection, DMCA automation, digital asset management, content protection',
  openGraph: {
    title: 'SportShield AI',
    description: 'AI-powered digital asset protection for sports organizations',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
