import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Football Crest Finder — A2UI Prototype",
  description: "An educational prototype demonstrating Google's A2UI approach",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-surface text-text-primary antialiased">
        {children}
      </body>
    </html>
  );
}
