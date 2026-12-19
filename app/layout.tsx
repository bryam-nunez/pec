import type { Metadata } from "next";
import type { JSX } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "PEC · Rail control center",
  description: "A control center for Spain’s railway network.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): JSX.Element {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
