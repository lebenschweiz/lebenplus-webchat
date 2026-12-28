import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import NativeBridge from "@/components/NativeBridge";
import { THEME_COLORS, THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Lebenplus",
  description: "Dein Begleiter für Job, Wohnen und Umzug in die Schweiz.",
  applicationName: "Lebenplus",
  appleWebApp: { capable: true, title: "Lebenplus", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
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
    <html lang="de" className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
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
