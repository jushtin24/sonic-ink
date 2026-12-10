// For adding custom fonts with other frameworks, see:
// https://tailwindcss.com/docs/font-family
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/src/components/ui/toast";
import "./globals.css";

const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Sonic Ink",
  description: "Sound-reactive PDF highlighting and AI-powered study notes.",
  icons: {
    icon: "/sonicInk-logo/icon.png",
    shortcut: "/sonicInk-logo/icon.png",
    apple: "/sonicInk-logo/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body
        className={`${fontSans.variable} min-h-full flex flex-col font-sans`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}