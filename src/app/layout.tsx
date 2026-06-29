import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";
import { Toaster } from 'sonner';

export const metadata: Metadata = {
  title: "EngineerVerse — Your First Engineering Job, Before Your First Job",
  description:
    "An AI-powered Engineering Operating System. Join a living AI software company, ship real features, debug production incidents, and earn a verified Engineering Transcript — not a certificate.",
  keywords: ["engineering simulation", "AI company", "software engineering practice", "coding bootcamp alternative", "engineering transcript"],
  openGraph: {
    title: "EngineerVerse",
    description: "The closest thing to a real engineering job that exists.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@300;400;500;600;700&family=Poppins:wght@300;400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
        <Toaster theme="dark" position="bottom-right" />
      </body>
    </html>
  );
}
