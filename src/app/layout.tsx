import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Warhammer Fantasy Companion",
  description: "A match in your hand",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
