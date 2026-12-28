import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Inter } from "next/font/google";
import NativeBridge from "@/components/NativeBridge";
import { THEME_COLORS, THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Schriften des Community-Designs (wie lebenplus-community.ch).
const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin", "latin-ext"], weight: ["500", "700"] });

export const metadata: Metadata = {
  title: "Lebenplus",
  description: "Dein Begleiter für Job, Wohnen und Umzug in die Schweiz.",
  applicationName: "Lebenplus",
  appleWebApp: { capable: true, title: "Lebenplus", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  // Startwert fuer das Standard-Design; das Theme-Skript passt die Farbe an die Wahl an.
  themeColor: THEME_COLORS.community.dark,
  // Verhindert das Zoom-Springen beim Fokussieren des Eingabefelds auf iOS.
  initialScale: 1,
  maximumScale: 1,
  width: "device-width",
  // Nutzt im App-Modus auch den Bereich um Notch und Home-Indikator.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-theme setzt das Skript vor React, daher die Warnung beim Hydrieren unterdruecken.
    <html lang="de" className={`${geistSans.variable} ${inter.variable} ${bricolage.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        {children}
        <NativeBridge />
      </body>
    </html>
  );
}
