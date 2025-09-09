import './globals.css';
import { ThemeProvider } from '~/components/providers/theme-provider';
import { ToastProvider } from '~/components/providers/toast-provider';
import Header from '~/components/header';
import Sidebar from '~/components/sidebar';
import { getSession } from '~/lib/auth';
import FlashToaster from '~/components/flash-toaster';
import { cookies } from 'next/headers';

export const metadata = {
  title: 'Vidhura FMS – SaaS',
  description: 'Financial management for accountants and clients'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const session = getSession();

  // ✅ Only pass primitives over the RSC boundary:
  const flashRaw = cookies().get('flash')?.value || null;

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen">
        <ThemeProvider>
          <ToastProvider />
          {/* Pass raw string; client parses it */}
          <FlashToaster flashRaw={flashRaw} />
          <Header />
          <div className="container py-6">
            {session ? (
              <div className="md:flex gap-6">
                <Sidebar />
                <div className="flex-1 min-w-0">{children}</div>
              </div>
            ) : (
              <div>{children}</div>
            )}
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
