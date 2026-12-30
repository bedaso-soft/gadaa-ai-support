import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata = {
  title: "Gadaa AI Support — Admin Dashboard",
  description: "AI-powered customer support administration platform by Gadaa Digital Solutions.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-page font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
