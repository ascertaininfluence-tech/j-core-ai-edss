import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Enterprise AI-EDSS | Supply Chain & Finance Copilot',
  description:
    'AI-powered Enterprise Decision Support System for supply chain optimization, cashflow budgeting, PDF policy RAG, and role-based financial advisory.',
  openGraph: {
    title: 'Enterprise AI-EDSS | Supply Chain & Finance Copilot',
    description:
      'AI-powered Enterprise Decision Support System for supply chain optimization, cashflow budgeting, PDF policy RAG, and role-based financial advisory.',
    type: 'website',
  },
  icons: {
    icon: '/assets/aistudio/image_6ef1fa90_6b824787.jpg',
    apple: '/assets/aistudio/image_6ef1fa90_6b824787.jpg',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Enterprise AI-EDSS | Supply Chain & Finance Copilot',
    description:
      'AI-powered Enterprise Decision Support System for supply chain optimization, cashflow budgeting, PDF policy RAG, and role-based financial advisory.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="bn">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased font-sans" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
