import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Serif, Manrope } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const sans = Manrope({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://fubrio.in"),
  title: "Fubrio | Software Studio, AI Tools and Digital Products",
  description:
    "Fubrio is an independent software studio in India. We design and build websites, apps, games, Discord bots and AI tools, and run FubriOne, Deoid and Bloom.",
  keywords: [
    "Fubrio",
    "software studio India",
    "web development",
    "AI tools",
    "Discord bot development",
    "FubriOne",
    "Deoid",
    "Bloom",
  ],
  applicationName: "Fubrio",
  authors: [{ name: "Fubrio", url: "https://fubrio.in" }],
  alternates: { canonical: "https://fubrio.in" },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/logo.png", type: "image/png", sizes: "512x512" },
    ],
    apple: "/logo.png",
  },
  openGraph: {
    type: "website",
    url: "https://fubrio.in",
    siteName: "Fubrio",
    title: "Fubrio | Software Studio, AI Tools and Digital Products",
    description:
      "Independent software studio in India. Websites, apps, AI tools, games and Discord bots, plus our own products FubriOne, Deoid and Bloom.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Fubrio" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Fubrio | Software Studio, AI Tools and Digital Products",
    description: "Independent software studio in India. Websites, apps, AI tools, games and bots.",
    images: ["/og-image.png"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#08080A",
  width: "device-width",
  initialScale: 1,
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Fubrio",
  url: "https://fubrio.in",
  logo: "https://fubrio.in/logo.png",
  email: "hello@fubrio.in",
  founder: { "@type": "Person", name: "K Nithin" },
  sameAs: [
    "https://www.linkedin.com/in/nithin-k-b8082a424",
    "https://discord.gg/UmcWh4VdGK",
    "https://fubrione.xyz",
    "https://deoid.xyz",
  ],
  description:
    "Fubrio is an independent software studio and digital technology company founded by K Nithin.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${serif.variable}`}>
      <body>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </body>
    </html>
  );
}
