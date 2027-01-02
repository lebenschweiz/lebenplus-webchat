import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Inter } from "next/font/google";
import LangProvider from "@/components/LangProvider";
import NativeBridge from "@/components/NativeBridge";
import { getLang } from "@/lib/i18n/server";
import { currentUser } from "@/lib/auth/session";
import { THEME_COLORS, THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic"],
});

// Schriften des Community-Designs (wie lebenplus-community.ch).
const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext", "cyrillic"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin", "latin-ext"], weight: ["500", "700"] });

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return {
    title: "Lebenplus",
    description:
      lang === "ru"
        ? "Твой помощник в поиске работы, жилья и переезде в Швейцарию."
        : lang === "en"
          ? "Your companion for jobs, housing and moving to Switzerland."
          : "Dein Begleiter für Job, Wohnen und Umzug in die Schweiz.",
    applicationName: "Lebenplus",
    appleWebApp: { capable: true, title: "Lebenplus", statusBarStyle: "default" },
    icons: { apple: "/apple-touch-icon.png" },
  };
}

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

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  return (
    // data-theme setzt das Skript vor React, daher die Warnung beim Hydrieren unterdruecken.
    <html lang={lang} className={`${geistSans.variable} ${inter.variable} ${bricolage.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <LangProvider lang={lang}>{children}</LangProvider>
        <NativeBridge loggedIn={Boolean(await currentUser())} />
      </body>
    </html>
  );
}
