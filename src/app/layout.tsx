import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "To-Do",
  description: "Simple, private to-do lists.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
