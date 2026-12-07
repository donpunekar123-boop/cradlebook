import type { Metadata, Viewport } from "next";
import { Amiri, Fraunces, Plus_Jakarta_Sans } from "next/font/google";

import { MotionProvider } from "@/components/providers/motion-provider";
import { ServiceWorker } from "@/components/providers/service-worker";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BRAND } from "@/lib/brand";
import "./globals.css";

// Body, navigation, charts and forms. One variable file covers 400–700.
const sans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

// Headings, the child's name and the age banner. Variable font: we use 400–600, with
// the SOFT axis for rounded terminals and opsz so large sizes get the display cut.
const serif = Fraunces({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "WONK", "opsz"],
  display: "swap",
});

// Arabic naskh serif for an Arabic-script name (NEXT_PUBLIC_APP_NAME_NATIVE); Fraunces has no
// Arabic glyphs. Not preloaded: the browser fetches it only when Arabic text is on screen, and
// other scripts fall back to the system's fonts.
const arabic = Amiri({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: { default: BRAND.name, template: `%s · ${BRAND.name}` },
  description: "A private keepsake of a child's growth, health and memories.",
  applicationName: BRAND.name,
  // Private app: never index, never follow, never cache in search.
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: "no-referrer",
  appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1528" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${sans.variable} ${serif.variable} ${arabic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <MotionProvider>
            <TooltipProvider>{children}</TooltipProvider>
          </MotionProvider>
          <ServiceWorker />
          {/* Frosted glass toasts (styled in globals.css): swipe to dismiss, stack on hover. */}
          <Toaster
            position="top-center"
            offset={{ top: "max(env(safe-area-inset-top), 0.75rem)" }}
            mobileOffset={{ top: "max(env(safe-area-inset-top), 0.75rem)" }}
            gap={10}
            toastOptions={{
              classNames: {
                toast: "!rounded-2xl !px-4 !py-3 !text-[0.9375rem]",
                error: "!text-destructive",
                actionButton: "!h-8 !text-label",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
