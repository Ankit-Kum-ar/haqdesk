import type { Metadata } from "next";
import { Doto, Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme/theme-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const doto = Doto({
  variable: "--font-doto",
  weight: ["700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "HaqDesk — Consumer Rights & Nodal Officer Escalation",
  description:
    "Turn a 30-second Hinglish/regional voice rant into a legally cited Nodal Officer escalation + NCH filing packet. Zero bank logins.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${doto.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen w-full bg-background text-foreground overflow-x-hidden transition-colors duration-300"
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
