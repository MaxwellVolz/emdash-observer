import type { Metadata } from "next";
import AppThemeProvider from '@/components/ThemeProvider';

export const metadata: Metadata = {
  title: "Em Dash Observer",
  description: "Visualizing Em dash frequency in Reddit comments over time",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <AppThemeProvider>
          {children}
        </AppThemeProvider>
      </body>
    </html>
  );
}
