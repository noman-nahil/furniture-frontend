import { APP_NAME, LOGO_PATH } from "@/lib/config";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { ConsentAndAnalytics } from "@/components/analytics/ConsentAndAnalytics";
import { ConsentDefaultsScript } from "@/components/analytics/ConsentDefaultsScript";
import { Toaster } from "react-hot-toast";
import { JsonLd, organizationJsonLd, websiteJsonLd } from "@/lib/seo/jsonLd";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  DEFAULT_TITLE,
  getSiteUrl,
  SITE_KEYWORDS,
  SITE_NAME,
  socialImageUrl,
} from "@/lib/seo/site";

// ─────────────────────────────────────────────
// Fonts
// ─────────────────────────────────────────────

// Bundled with the app (app/fonts, SIL Open Font License) so the build
// never depends on reaching Google Fonts. Variable fonts: every weight.
const geistSans = localFont({
  src: "./fonts/Geist-Variable.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});

const geistMono = localFont({
  src: "./fonts/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
});

// ─────────────────────────────────────────────
// Metadata
// ─────────────────────────────────────────────

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${APP_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  keywords: [...SITE_KEYWORDS],
  authors: [{ name: APP_NAME }],
  creator: APP_NAME,
  publisher: APP_NAME,
  applicationName: APP_NAME,
  category: "shopping",
  // No site-wide canonical: each indexable page sets its own via
  // buildPageMetadata. A root "/" here would leak onto every page that
  // forgets to override it. Icons come from app/icon.png + app/apple-icon.png.
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: siteUrl,
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: socialImageUrl(),
        secureUrl: socialImageUrl(),
        width: DEFAULT_OG_IMAGE.width,
        height: DEFAULT_OG_IMAGE.height,
        alt: DEFAULT_OG_IMAGE.alt,
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [socialImageUrl()],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  other: {
    "og:logo": LOGO_PATH,
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#FAFAF8",
  width: "device-width",
  initialScale: 1,
};

// ─────────────────────────────────────────────
// Layout
// ─────────────────────────────────────────────

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ConsentDefaultsScript />
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={websiteJsonLd()} />
        <AuthProvider>
          <ConsentAndAnalytics>
          {children}

          <Toaster
              position="top-right"
              toastOptions={{
                duration: 2500,
                style: {
                  background: "#FAFAF8",
                  color: "#1A1A1A",
                  border: "1px solid #E8E2D9",
                  borderRadius: "12px",
                  padding: "12px 16px",
                  marginTop: "70px",
                  boxShadow: "0 8px 24px rgba(26,26,26,0.10), 0 2px 6px rgba(26,26,26,0.06)",
                  fontSize: "14px",
                  fontWeight: "500",
                  maxWidth: "380px",
                },
                success: {
                  style: {
                    background: "#F0FAF4",
                    border: "1px solid #A7D7B8",
                    color: "#1A3D2B",
                  },
                  iconTheme: {
                    primary: "#2D6A4F",
                    secondary: "#F0FAF4",
                  },
                },
                error: {
                  style: {
                    background: "#FDF2F2",
                    border: "1px solid #F5C0BB",
                    color: "#7A1F1F",
                  },
                  iconTheme: {
                    primary: "#C0392B",
                    secondary: "#FDF2F2",
                  },
                },
              }}
            />
          </ConsentAndAnalytics>
        </AuthProvider>
      </body>
    </html>
  );
}
