import type { Metadata } from "next";
import { Chakra_Petch, Outfit } from "next/font/google";
import "./globals.css";
import { AppChrome } from "@/components/app-chrome";

const display = Chakra_Petch({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const body = Outfit({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "AURA7F Clan Community",
    template: "%s | AURA7F Clan",
  },
  description:
    "AURA7F clan community — clan events, member contributions, roadmaps, and achievements.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const captainEmail = process.env.CAPTAIN_EMAIL || "";
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} antialiased`}>
        <div className="page-wrap min-h-screen flex flex-col">
          <AppChrome captainEmail={captainEmail}>{children}</AppChrome>
        </div>
      </body>
    </html>
  );
}
