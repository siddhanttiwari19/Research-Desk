import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Research Desk — Multi-Agent Investment Intelligence",
  description:
    "Evidence-grounded multi-agent investment research, contradiction detection, and Bull-vs-Bear debate engine.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#090d16] text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
