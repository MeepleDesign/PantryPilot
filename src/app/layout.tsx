import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Figtree, Geist_Mono, Outfit } from "next/font/google";
import { ToastProvider } from "@/components/toast";
import { NavigationFeedback } from "@/components/navigation-feedback";
import { ThemeScript } from "@/components/theme-script";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "PantryNavigator",
  description: "Plan meals, track your pantry, and shop smarter.",
  applicationName: "PantryNavigator",
  openGraph: {
    title: "PantryNavigator",
    description: "Plan meals, track your pantry, and shop smarter.",
    siteName: "PantryNavigator",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PantryNavigator",
    description: "Plan meals, track your pantry, and shop smarter.",
  },
};

// Tints the mobile browser bar to match the app's top bar (surface colour).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#1c2024" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${outfit.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Suspense fallback={null}>
          <NavigationFeedback />
        </Suspense>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
